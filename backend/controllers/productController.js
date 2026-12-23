import Product from '../models/Product.js';
import Category from '../models/Category.js';

const slugify = (text) =>
  text.toString().toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

// GET /api/products
export const getProducts = async (req, res) => {
  try {
    const {
      search,
      category,
      model,
      minPrice,
      maxPrice,
      sort,
      featured,
      page = 1,
      limit = 50,
      all,
    } = req.query;

    const filter = {};
    // Public listing hides inactive products unless admin asks for all
    if (all !== 'true') filter.isActive = true;

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
        { compatibleModels: { $elemMatch: { $regex: search, $options: 'i' } } },
      ];
    }

    if (category) {
      // allow category id or slug/name
      const cat = await Category.findOne({ $or: [{ _id: category.match(/^[0-9a-fA-F]{24}$/) ? category : null }, { slug: category }, { name: category }] });
      if (cat) filter.category = cat._id;
      else filter.categoryName = category;
    }

    if (model) {
      filter.compatibleModels = { $elemMatch: { $regex: model, $options: 'i' } };
    }

    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    if (featured === 'true') filter.isFeatured = true;

    let sortOption = { createdAt: -1 };
    if (sort === 'price_asc') sortOption = { price: 1 };
    if (sort === 'price_desc') sortOption = { price: -1 };
    if (sort === 'name_asc') sortOption = { name: 1 };
    if (sort === 'newest') sortOption = { createdAt: -1 };

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.min(100, Math.max(1, Number(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(filter).populate('category', 'name slug').sort(sortOption).skip(skip).limit(limitNum),
      Product.countDocuments(filter),
    ]);

    res.json({
      products,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      total,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/products/:id
export const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    let product = null;
    if (id.match(/^[0-9a-fA-F]{24}$/)) {
      product = await Product.findById(id).populate('category', 'name slug');
    }
    if (!product) {
      product = await Product.findOne({ slug: id }).populate('category', 'name slug');
    }
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/products (admin)
export const createProduct = async (req, res) => {
  try {
    const {
      name, description, category, sku, hsnCode, price, mrp, stock,
      image, compatibleModels, brand, isFeatured, isActive,
    } = req.body;

    if (!name || !description || !category || !sku || !hsnCode || price === undefined || stock === undefined || !image) {
      return res.status(400).json({ message: 'Please provide all required product fields' });
    }

    const cat = await Category.findById(category);
    if (!cat) return res.status(400).json({ message: 'Invalid category' });

    const slugBase = slugify(name);
    let slug = slugBase;
    let counter = 1;
    while (await Product.findOne({ slug })) {
      slug = `${slugBase}-${counter++}`;
    }

    const existsSku = await Product.findOne({ sku });
    if (existsSku) return res.status(400).json({ message: 'SKU already exists' });

    const models = Array.isArray(compatibleModels)
      ? compatibleModels
      : typeof compatibleModels === 'string'
        ? compatibleModels.split(',').map((s) => s.trim()).filter(Boolean)
        : [];

    const product = await Product.create({
      name,
      slug,
      description,
      category: cat._id,
      categoryName: cat.name,
      sku,
      hsnCode,
      price: Number(price),
      mrp: Number(mrp || 0),
      stock: Number(stock),
      image,
      compatibleModels: models,
      brand: brand || 'Universal',
      isFeatured: !!isFeatured,
      isActive: isActive !== undefined ? !!isActive : true,
    });

    res.status(201).json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/products/:id (admin)
export const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const updatable = ['name', 'description', 'sku', 'hsnCode', 'price', 'mrp', 'stock', 'image', 'brand', 'isFeatured', 'isActive'];
    updatable.forEach((field) => {
      if (req.body[field] !== undefined) product[field] = req.body[field];
    });

    if (req.body.name) {
      const slugBase = slugify(req.body.name);
      let slug = slugBase;
      let counter = 1;
      while (await Product.findOne({ slug, _id: { $ne: product._id } })) {
        slug = `${slugBase}-${counter++}`;
      }
      product.slug = slug;
    }

    if (req.body.category) {
      const cat = await Category.findById(req.body.category);
      if (!cat) return res.status(400).json({ message: 'Invalid category' });
      product.category = cat._id;
      product.categoryName = cat.name;
    }

    if (req.body.compatibleModels !== undefined) {
      product.compatibleModels = Array.isArray(req.body.compatibleModels)
        ? req.body.compatibleModels
        : String(req.body.compatibleModels).split(',').map((s) => s.trim()).filter(Boolean);
    }

    const updated = await product.save();
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE /api/products/:id (admin)
export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    await product.deleteOne();
    res.json({ message: 'Product removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/products/meta/filters - helper for filter dropdowns
export const getProductFilters = async (req, res) => {
  try {
    const models = await Product.distinct('compatibleModels', { isActive: true });
    const prices = await Product.find({ isActive: true }).select('price').sort({ price: 1 });
    const minPrice = prices.length ? prices[0].price : 0;
    const maxPrice = prices.length ? prices[prices.length - 1].price : 0;
    res.json({ models: models.filter(Boolean).sort(), minPrice, maxPrice });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
