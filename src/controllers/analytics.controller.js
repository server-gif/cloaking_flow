export const createAnalyticsController = (analytics) => ({
  forLink: (req, res) =>
    res.json({ data: analytics.forLink(req.params.shortCode, Number(req.query.days ?? 7)) }),
});
