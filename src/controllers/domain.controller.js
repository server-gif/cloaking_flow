const primaryHost = (req) => String(req.hostname ?? '').toLowerCase();

export const createDomainController = (domains) => ({
  list: (req, res) => res.json({ data: { primary_host: primaryHost(req), domains: domains.list() } }),
  activity: (req, res) => res.json({ data: { hosts: domains.activity(primaryHost(req)) } }),
  create: (req, res) => res.status(201).json({ data: domains.create(req.body) }),
  verify: async (req, res) => res.json({ data: await domains.verify(req.id) }),
  remove: (req, res) => {
    domains.remove(req.id);
    res.json({ data: null });
  },
});
