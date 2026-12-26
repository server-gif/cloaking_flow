export const createStatsController = (stats) => ({
  summary: (req, res) => res.json({ data: stats.summary(req.query.range ?? 'today') }),
});
