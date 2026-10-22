import { IChartApi } from './create-chart';
import { MouseEventParams } from './ichart-api';
import { TimeRangeChangeEventHandler } from './itime-scale-api';
import { ISeriesApi } from './iseries-api';

import { Time } from '../model/horz-scale-behavior-time/types';
import { SeriesType } from '../model/series-options';

export interface ChartSynchronizationOptions {
	/**
	 * Share the visible time range between the charts. Default: `true`.
	 */
	timeScale?: boolean;

	/**
	 * Share the crosshair between the charts. Default: `true`.
	 *
	 * The vertical position comes from the value of each chart's own price series
	 * at the hovered time, so charts on different symbols keep their own scale.
	 */
	crosshair?: boolean;
}

/**
 * Removes every subscription created by {@link synchronizeCharts}.
 *
 * A bare function is returned instead of an object: property names of a returned
 * object literal are renamed by the production build's property-rename transformer,
 * and the rename would not match the published typings.
 */
export type ChartSynchronization = () => void;

interface ChartSubscription {
	chart: IChartApi;
	handler: TimeRangeChangeEventHandler<Time>;
}

interface CrosshairSubscription {
	chart: IChartApi;
	handler: (param: MouseEventParams<Time>) => void;
}

/** 가격 기준 계열로 쓸 유형 — 거래량 히스토그램은 제외한다. */
const PriceSeriesTypes: readonly SeriesType[] = ['Candlestick', 'Bar', 'Line', 'Area', 'Baseline'];

function timeOrder(time: Time): number {
	if (typeof time === 'number') {
		return time;
	}

	if (typeof time === 'string') {
		return Date.parse(time) / 1000;
	}

	return time.year * 10000 + time.month * 100 + time.day;
}

/**
 * 데이터 아이템의 필드를 읽는다.
 *
 * 이 패키지의 배포 빌드는 내부 속성 이름 변환기(ts-transformer-properties-rename)를 거친다.
 * 그래서 점 표기 접근(`item.time`)은 빌드에서 내부 이름으로 바뀌고, 공개 API 가 내놓는
 * 공개 이름과 어긋난다. 문자열을 인자로 넘기는 Reflect.get 만 이름을 그대로 유지한다.
 */
function field(item: unknown, name: string): unknown {
	return Reflect.get(item as object, name);
}

function priceOf(item: unknown): number | null {
	const close = field(item, 'close');

	if (typeof close === 'number') {
		return close;
	}

	const value = field(item, 'value');

	if (typeof value === 'number') {
		return value;
	}

	return null;
}

/** 계열 데이터는 시간 오름차순이므로 이진 탐색으로 해당 시점의 값을 찾는다. */
function priceAtTime(series: ISeriesApi<SeriesType, Time>, time: Time): number | null {
	const data = series.data() as readonly unknown[];
	const target = timeOrder(time);

	let from = 0;
	let to = data.length - 1;

	while (from <= to) {
		const middle = (from + to) >> 1;
		const order = timeOrder(field(data[middle], 'time') as Time);

		if (order === target) {
			return priceOf(data[middle]);
		}

		if (order < target) {
			from = middle + 1;
		} else {
			to = middle - 1;
		}
	}

	return null;
}

function priceSeriesOf(chart: IChartApi): ISeriesApi<SeriesType, Time> | null {
	const firstPane = chart.panes()[0];

	if (firstPane === undefined) {
		return null;
	}

	for (const series of firstPane.getSeries()) {
		if (PriceSeriesTypes.includes(series.seriesType())) {
			return series;
		}
	}

	return null;
}

/**
 * Keeps several charts on the same time range and crosshair.
 *
 * Only the chart the pointer is on leads. The others follow and never write back.
 * A guard that merely blocks re-entry is not enough: the library applies a range change on the
 * next frame, so a follower's echo returns after the guard is released. A follower whose data is
 * shorter also clamps the range it was given, and that clamped range would come back to the leader
 * and shrink its view on every frame — which reads as zooming while dragging.
 */
export function synchronizeCharts(charts: readonly IChartApi[], options: ChartSynchronizationOptions = {}): ChartSynchronization {
	const syncTimeScale = options.timeScale ?? true;
	const syncCrosshair = options.crosshair ?? true;

	let leader: IChartApi | null = null;

	const applyToOthers = (source: IChartApi, apply: (target: IChartApi) => void): void => {
		if (source !== leader) {
			return;
		}

		for (const target of charts) {
			if (target !== source) {
				apply(target);
			}
		}
	};

	const applyCrosshair = (target: IChartApi, time: Time | undefined): void => {
		const series = priceSeriesOf(target);

		if (series === null || time === undefined) {
			target.clearCrosshairPosition(true);
			return;
		}

		const price = priceAtTime(series, time);

		if (price === null) {
			target.clearCrosshairPosition(true);
			return;
		}

		target.setCrosshairPosition(price, time, series);
	};

	const timeSubscriptions: ChartSubscription[] = [];
	const crosshairSubscriptions: CrosshairSubscription[] = [];
	const pointerListeners: { element: HTMLElement; type: string; handler: EventListener }[] = [];

	for (const source of charts) {
		const element = source.chartElement();
		const pointerHandler: EventListener = () => {
			leader = source;
		};

		for (const type of ['pointermove', 'pointerdown', 'wheel']) {
			element.addEventListener(type, pointerHandler, { capture: true, passive: true });
			pointerListeners.push({ element, type, handler: pointerHandler });
		}

		if (syncTimeScale) {
			const handler: TimeRangeChangeEventHandler<Time> = (range): void => {
				if (range === null) {
					return;
				}

				applyToOthers(source, (target: IChartApi) => {
					target.timeScale().setVisibleRange({ from: range.from, to: range.to });
				});
			};

			source.timeScale().subscribeVisibleTimeRangeChange(handler);
			timeSubscriptions.push({ chart: source, handler });
		}

		if (syncCrosshair) {
			const handler = (param: MouseEventParams<Time>): void => {
				const time = param.time;

				applyToOthers(source, (target: IChartApi) => {
					applyCrosshair(target, time);
				});
			};

			source.subscribeCrosshairMove(handler);
			crosshairSubscriptions.push({ chart: source, handler });
		}
	}

	return (): void => {
		for (const listener of pointerListeners) {
			listener.element.removeEventListener(listener.type, listener.handler, { capture: true });
		}

		for (const subscription of timeSubscriptions) {
			subscription.chart.timeScale().unsubscribeVisibleTimeRangeChange(subscription.handler);
		}

		for (const subscription of crosshairSubscriptions) {
			subscription.chart.unsubscribeCrosshairMove(subscription.handler);
		}

		pointerListeners.length = 0;
		timeSubscriptions.length = 0;
		crosshairSubscriptions.length = 0;
	};
}
