const THEME_COLORS = {
  dark: {
    font: "#e6edf3",
    grid: "rgba(148, 163, 184, 0.22)",
    zero: "rgba(148, 163, 184, 0.28)",
    polarGrid: "rgba(148, 163, 184, 0.22)",
  },
  light: {
    font: "#172033",
    grid: "rgba(23, 32, 51, 0.16)",
    zero: "rgba(23, 32, 51, 0.24)",
    polarGrid: "rgba(23, 32, 51, 0.16)",
  },
};

export function buildPlotLayout(theme, title, extra = {}) {
  const palette = THEME_COLORS[theme] ?? THEME_COLORS.dark;
  const base = {
    title,
    autosize: true,
    paper_bgcolor: "transparent",
    plot_bgcolor: "transparent",
    font: { color: palette.font },
    margin: { l: 50, r: 20, t: 40, b: 40 },
    xaxis: {
      gridcolor: palette.grid,
      zerolinecolor: palette.zero,
      linecolor: palette.zero,
      tickfont: { color: palette.font },
      titlefont: { color: palette.font },
    },
    yaxis: {
      gridcolor: palette.grid,
      zerolinecolor: palette.zero,
      linecolor: palette.zero,
      tickfont: { color: palette.font },
      titlefont: { color: palette.font },
    },
    legend: {
      font: { color: palette.font },
    },
    polar: {
      bgcolor: "transparent",
      radialaxis: {
        visible: true,
        gridcolor: palette.polarGrid,
        linecolor: palette.zero,
        tickfont: { color: palette.font },
      },
      angularaxis: {
        gridcolor: palette.polarGrid,
        linecolor: palette.zero,
        tickfont: { color: palette.font },
      },
    },
  };

  return {
    ...base,
    ...extra,
    font: { ...base.font, ...extra.font },
    margin: { ...base.margin, ...extra.margin },
    xaxis: { ...base.xaxis, ...extra.xaxis },
    yaxis: { ...base.yaxis, ...extra.yaxis },
    legend: { ...base.legend, ...extra.legend },
    polar: {
      ...base.polar,
      ...extra.polar,
      radialaxis: { ...base.polar.radialaxis, ...(extra.polar?.radialaxis ?? {}) },
      angularaxis: { ...base.polar.angularaxis, ...(extra.polar?.angularaxis ?? {}) },
    },
  };
}

export function buildPlotConfig() {
  return { displayModeBar: false, responsive: true };
}
