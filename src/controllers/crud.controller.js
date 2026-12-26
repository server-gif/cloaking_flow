// Websites, links and ads expose the same four actions on their service.
export const createCrudController = (service) => ({
  list: (req, res) => res.json({ data: service.list() }),
  create: (req, res) => res.status(201).json({ data: service.create(req.body) }),
  update: (req, res) => res.json({ data: service.update(req.id, req.body) }),
  remove: (req, res) => {
    service.remove(req.id);
    res.json({ data: null });
  },
});
