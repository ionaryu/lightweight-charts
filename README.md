<!-- markdownlint-disable no-inline-html first-line-h1 -->

<div align="center">
  <a href="https://www.tradingview.com/lightweight-charts/" target="_blank">
    <img width="200" src="https://github.com/tradingview/lightweight-charts/raw/master/.github/logo.svg?sanitize=true" alt="Lightweight Charts logo">
  </a>

  <h1>Lightweight Charts™</h1>

  [![CircleCI][ci-img]][ci-link]
  [![npm version][npm-version-img]][npm-link]
  [![npm bundle size][bundle-size-img]][bundle-size-link]
  [![Dependencies count][deps-count-img]][bundle-size-link]
  [![Downloads][npm-downloads-img]][npm-link]
</div>

<!-- markdownlint-enable no-inline-html -->

## Fork

This repository is a fork of [TradingView Lightweight Charts™](https://github.com/tradingview/lightweight-charts) maintained by [ionaryu](https://github.com/ionaryu), based on upstream v5.3.0. It is not affiliated with, endorsed by, or supported by TradingView, and the upstream project remains the canonical source for the library.

The published package is scoped to this fork: `npm install @ionaryu/lightweight-charts`.

### What differs from upstream v5.3.0

Everything not listed here matches upstream v5.3.0.

**Added API**

- `synchronizeCharts(charts, options?)` keeps several charts on one time range and one crosshair. `timeScale` and `crosshair` both default to `true`, and `priceSeries` picks the series whose value sets the vertical crosshair position. It returns a disposer that removes every subscription it made. A follower is aligned by the nearest time, so a chart whose data skips the hovered time still receives the crosshair, and it is moved with `setCrosshairPosition`, which does not notify the follower's own crosshair subscribers.

  ```ts
  import { createChart, synchronizeCharts, CandlestickSeries } from '@ionaryu/lightweight-charts';

  const priceChart = createChart(priceContainer);
  const volumeChart = createChart(volumeContainer);
  // ...add series to both charts
  const stopSynchronizing = synchronizeCharts([priceChart, volumeChart]);
  // later: stopSynchronizing();
  ```

- `chart.batch(callback)` runs the callback and recalculates the panes once when it returns, instead of once per `setData`/`update` call. Only synchronous work is batched, and the chart must not be removed inside the callback.

  ```ts
  chart.batch(() => {
      candlestickSeries.setData(candles);
      volumeSeries.setData(volumes);
  });
  ```

- `handleScale.priceAxisWheelZoom` (default `false`) zooms the price axis with the mouse wheel.

**Fixed**

- On a logarithmic price scale, price-axis zoom keeps the same data value under the cursor; the zoom centre is converted to and from log space.
- Price-axis wheel zoom uses the same movement unit and activation conditions as the chart's other wheel handlers.

**Packaging and release only**

- Publishes to npm as `@ionaryu/lightweight-charts` through `scripts/publish-fork.mjs`, which sets `repository` to this fork and ships the upstream `NOTICE`.
- `.github/workflows/publish.yml` publishes with npm trusted publishing (OIDC) and provenance.
- `.github/workflows/release.yml` creates a GitHub Release from a `v*` tag, and the `prepare` script builds the release bundles on install.
- pkg.pr.new previews run on demand only in this fork.

**Source files changed against upstream v5.3.0**: `src/api/chart-api.ts`, `src/api/ichart-api.ts`, `src/api/options/chart-options-defaults.ts`, `src/api/synchronization.ts` (new), `src/gui/price-axis-widget.ts`, `src/index.ts`, `src/model/chart-model.ts`, `src/model/price-scale.ts`.

License: Apache-2.0 with the upstream [`NOTICE`](./NOTICE) retained. The TradingView name, logo, and the "Lightweight Charts" trademark are not covered by that license.

[Demos][demo-url] | [Documentation](https://tradingview.github.io/lightweight-charts/) | [Reddit](https://www.reddit.com/r/TradingView/)

TradingView Lightweight Charts™ are one of the smallest and fastest financial HTML5 charts.

The Lightweight Charts™ library is the best choice for you if you want to display financial data as an interactive chart on your web page, or replace static image charts with interactive ones. It does this without affecting your web page's loading speed and performance.
The size of the library is close to static images but if you have dozens of image charts on a web page then using this library can make the size of your web page smaller.

The library provides a rich set of charting capabilities out of the box, but you can also extend its functionality by building custom plugins. Browse the [plugin catalog](https://tradingview.github.io/lightweight-charts/plugins) for ready-made plugins, or see the [interactive plugin examples](https://tradingview.github.io/lightweight-charts/plugin-examples/) and [plugin-examples/README.md](https://github.com/tradingview/lightweight-charts/tree/master/plugin-examples) to build your own.

Take a look at [awesome-tradingview](https://github.com/tradingview/awesome-tradingview?tab=readme-ov-file#lightweight-charts) for related projects created by our community members.

## Installing

### es6 via npm

```bash
npm install @ionaryu/lightweight-charts
```

### From the fork's Git repository

To build the fork from source instead of installing the published package:

```bash
npm install github:ionaryu/lightweight-charts
```

The import and usage below applies to both npm installation options:

```js
import { createChart, LineSeries } from '@ionaryu/lightweight-charts';

const chart = createChart(document.body, { width: 400, height: 300 });
const lineSeries = chart.addSeries(LineSeries);
lineSeries.setData([
    { time: '2019-04-11', value: 80.01 },
    { time: '2019-04-12', value: 96.63 },
    { time: '2019-04-13', value: 76.64 },
    { time: '2019-04-14', value: 81.89 },
    { time: '2019-04-15', value: 74.43 },
    { time: '2019-04-16', value: 80.01 },
    { time: '2019-04-17', value: 96.63 },
    { time: '2019-04-18', value: 76.64 },
    { time: '2019-04-19', value: 81.89 },
    { time: '2019-04-20', value: 74.43 },
]);
```

### CDN

You can use [unpkg](https://unpkg.com/):

<https://unpkg.com/@ionaryu/lightweight-charts/dist/lightweight-charts.standalone.production.js>

The standalone version creates `window.LightweightCharts` object with all exports from `esm` version:

```js
const chart = LightweightCharts.createChart(document.body, { width: 400, height: 300 });
const lineSeries = chart.addSeries(LightweightCharts.LineSeries);
lineSeries.setData([
    { time: '2019-04-11', value: 80.01 },
    { time: '2019-04-12', value: 96.63 },
    { time: '2019-04-13', value: 76.64 },
    { time: '2019-04-14', value: 81.89 },
    { time: '2019-04-15', value: 74.43 },
    { time: '2019-04-16', value: 80.01 },
    { time: '2019-04-17', value: 96.63 },
    { time: '2019-04-18', value: 76.64 },
    { time: '2019-04-19', value: 81.89 },
    { time: '2019-04-20', value: 74.43 },
]);
```

### Build variants

|Dependencies included|Mode|ES module|IIFE (`window.LightweightCharts`)|
|-|-|-|-|
|No|PROD|`lightweight-charts.production.mjs`|N/A|
|No|DEV|`lightweight-charts.development.mjs`|N/A|
|Yes (standalone)|PROD|`lightweight-charts.standalone.production.mjs`|`lightweight-charts.standalone.production.js`|
|Yes (standalone)|DEV|`lightweight-charts.standalone.development.mjs`|`lightweight-charts.standalone.development.js`|

## AI coding assistants

This repository ships two [Agent Skills](https://github.com/tradingview/lightweight-charts/tree/master/.github/skills) for AI coding assistants, such as Claude Code and Codex. The skills give the assistant current v5 knowledge to work from, instead of outdated snippets it may remember from training:

- [`lightweight-charts`](https://github.com/tradingview/lightweight-charts/blob/master/.github/skills/lightweight-charts/SKILL.md) is about *using* the library. It covers the v5 API conventions, the mental model, and common time, scale, marker, plugin, and wrapper foot-guns.
- [`lightweight-charts-plugin-authoring`](https://github.com/tradingview/lightweight-charts/blob/master/.github/skills/lightweight-charts-plugin-authoring/SKILL.md) is about *writing* a [plugin](https://tradingview.github.io/lightweight-charts/docs/plugins/intro). The skill helps choose between a custom series and a primitive, build on `@tradingview/lwc-toolkit`, and learn from the official plugin packages. It also warns about the common autoscale, whitespace, and hit-test traps. The `create-lwc-plugin` wizard offers to install this skill into a new plugin project.

Install either or both with the `skills` CLI; add `--skill <name>` to pick one of the two:

```console
npx skills add ionaryu/lightweight-charts
```

## Development

See [BUILDING.md](./BUILDING.md) for instructions on how to build `lightweight-charts` from source.

## License

Licensed under the Apache License, Version 2.0 (the "License"); you may not use this software except in compliance with the License.
You may obtain a copy of the License in the [LICENSE](./LICENSE) file.
Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the specific language governing permissions and limitations under the License.

This fork retains the upstream `NOTICE` file and publishes under the `@ionaryu` scope; see the Fork section above.

This software incorporates several parts of tslib (<https://github.com/Microsoft/tslib>, (c) Microsoft Corporation) that are covered by BSD Zero Clause License.

This license requires specifying TradingView as the product creator.
You shall add the "attribution notice" from the NOTICE file and a link to <https://www.tradingview.com/> to the page of your website or mobile application that is available to your users.
As thanks for creating this product, we'd be grateful if you add it in a prominent place.
You can use the [`attributionLogo`](https://tradingview.github.io/lightweight-charts/docs/api/interfaces/LayoutOptions#attributionLogo) chart option for displaying an appropriate link to <https://www.tradingview.com/> on the chart itself, which will satisfy the link requirement.

[demo-url]: https://www.tradingview.com/lightweight-charts/

[ci-img]: https://img.shields.io/circleci/build/github/tradingview/lightweight-charts.svg
[ci-link]: https://circleci.com/gh/tradingview/lightweight-charts

[npm-version-img]: https://badge.fury.io/js/lightweight-charts.svg
[npm-downloads-img]: https://img.shields.io/npm/dm/lightweight-charts.svg
[npm-link]: https://www.npmjs.com/package/lightweight-charts

[bundle-size-img]: https://badgen.net/bundlephobia/minzip/lightweight-charts
[deps-count-img]: https://img.shields.io/badge/dynamic/json.svg?label=dependencies&color=brightgreen&query=$.dependencyCount&uri=https%3A%2F%2Fbundlephobia.com%2Fapi%2Fsize%3Fpackage%3Dlightweight-charts
[bundle-size-link]: https://bundlephobia.com/result?p=lightweight-charts
