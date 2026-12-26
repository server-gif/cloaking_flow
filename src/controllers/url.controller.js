export const createUrlController = (links) => ({
  list: (req, res) => res.json(links.list(req.query)),
  get: (req, res) => res.json({ data: { url: links.find(req.id) } }),
  create: (req, res) => res.status(201).json({ data: links.create(req.body) }),
  update: (req, res) => res.json({ data: links.update(req.id, req.body) }),
  toggle: (req, res) => res.json({ data: links.toggle(req.id, req.body.is_active) }),
  remove: (req, res) => {
    links.remove(req.id);
    res.json({ data: null });
  },
});
