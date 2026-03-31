import { Router } from 'express';
import { prisma } from '../prisma';
import { authenticate, requireWriteAccess } from '../middleware/auth';
import { clientSchema, vendorSchema, employeeSchema, taxonomySchema } from '../schemas/partySchemas';
import { parsePagination, parseSort } from '../utils/pagination';

const router = Router();

router.use(authenticate);

// Clients
router.get('/clients', async (req, res, next) => {
  try {
    const { skip, take, page, pageSize } = parsePagination(req.query);
    const { sortBy, sortOrder } = parseSort(req.query, ['createdAt', 'name'], 'createdAt');
    const where = { deletedAt: null };
    const [items, total] = await Promise.all([
      prisma.client.findMany({ skip, take, where, orderBy: { [sortBy]: sortOrder } }),
      prisma.client.count({ where }),
    ]);
    res.json({ data: items, pagination: { page, pageSize, total } });
  } catch (err) {
    next(err);
  }
});

router.post('/clients', requireWriteAccess, async (req, res, next) => {
  try {
    const data = clientSchema.parse(req.body);
    const client = await prisma.client.create({ data: { ...data } });
    res.status(201).json(client);
  } catch (err) {
    next(err);
  }
});

router.put('/clients/:id', requireWriteAccess, async (req, res, next) => {
  try {
    const data = clientSchema.parse(req.body);
    const client = await prisma.client.update({ where: { id: req.params.id }, data });
    res.json(client);
  } catch (err) {
    next(err);
  }
});

router.delete('/clients/:id', requireWriteAccess, async (req, res, next) => {
  try {
    await prisma.client.update({ where: { id: req.params.id }, data: { deletedAt: new Date() } });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// Vendors
router.get('/vendors', async (req, res, next) => {
  try {
    const { skip, take, page, pageSize } = parsePagination(req.query);
    const { sortBy, sortOrder } = parseSort(req.query, ['createdAt', 'name'], 'createdAt');
    const where = { deletedAt: null };
    const [items, total] = await Promise.all([
      prisma.vendor.findMany({ skip, take, where, orderBy: { [sortBy]: sortOrder } }),
      prisma.vendor.count({ where }),
    ]);
    res.json({ data: items, pagination: { page, pageSize, total } });
  } catch (err) {
    next(err);
  }
});

router.post('/vendors', requireWriteAccess, async (req, res, next) => {
  try {
    const data = vendorSchema.parse(req.body);
    const vendor = await prisma.vendor.create({ data });
    res.status(201).json(vendor);
  } catch (err) {
    next(err);
  }
});

router.put('/vendors/:id', requireWriteAccess, async (req, res, next) => {
  try {
    const data = vendorSchema.parse(req.body);
    const vendor = await prisma.vendor.update({ where: { id: req.params.id }, data });
    res.json(vendor);
  } catch (err) {
    next(err);
  }
});

router.delete('/vendors/:id', requireWriteAccess, async (req, res, next) => {
  try {
    await prisma.vendor.update({ where: { id: req.params.id }, data: { deletedAt: new Date() } });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// Employees
router.get('/employees', async (_req, res, next) => {
  try {
    const employees = await prisma.employee.findMany({ 
      where: { deletedAt: null },
      orderBy: { name: 'asc' } 
    });
    res.json(employees);
  } catch (err) {
    next(err);
  }
});

router.post('/employees', requireWriteAccess, async (req, res, next) => {
  try {
    const data = employeeSchema.parse(req.body);
    const employee = await prisma.employee.create({ data: { ...data, startDate: data.startDate ? new Date(data.startDate) : undefined } });
    res.status(201).json(employee);
  } catch (err) {
    next(err);
  }
});

router.put('/employees/:id', requireWriteAccess, async (req, res, next) => {
  try {
    const data = employeeSchema.parse(req.body);
    const employee = await prisma.employee.update({
      where: { id: req.params.id },
      data: { ...data, startDate: data.startDate ? new Date(data.startDate) : undefined },
    });
    res.json(employee);
  } catch (err) {
    next(err);
  }
});

router.delete('/employees/:id', requireWriteAccess, async (req, res, next) => {
  try {
    await prisma.employee.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date() },
    });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// Taxonomies: categories, projects, tags
const taxonomyHandlers = (
  name: 'category' | 'project' | 'tag',
  plural: string,
  model: any
) => {
  router.get(`/${plural}`, async (_req, res, next) => {
    try {
      const items = await model.findMany({ orderBy: { name: 'asc' } });
      res.json(items);
    } catch (err) {
      next(err);
    }
  });

  router.post(`/${plural}`, requireWriteAccess, async (req, res, next) => {
    try {
      const data = taxonomySchema.parse(req.body);
      const item = await model.create({ data });
      res.status(201).json(item);
    } catch (err) {
      next(err);
    }
  });
};

taxonomyHandlers('category', 'categories', prisma.category);
taxonomyHandlers('project', 'projects', prisma.project);
taxonomyHandlers('tag', 'tags', prisma.tag);

export default router;
