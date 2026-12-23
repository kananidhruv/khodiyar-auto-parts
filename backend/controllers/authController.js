import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  addresses: user.addresses || [],
});

// POST /api/auth/register
export const registerUser = async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: 'Please provide name, email, phone and password' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(400).json({ message: 'An account with this email already exists' });
    }
    const user = await User.create({ name, email, phone, password });
    return res.status(201).json({
      ...sanitizeUser(user),
      token: generateToken(user._id),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// POST /api/auth/login
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    const user = await User.findOne({ email: email.toLowerCase() });
    if (user && (await user.matchPassword(password))) {
      return res.json({
        ...sanitizeUser(user),
        token: generateToken(user._id),
      });
    }
    return res.status(401).json({ message: 'Invalid email or password' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// GET /api/auth/profile
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json(sanitizeUser(user));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// PUT /api/auth/profile
export const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.name = req.body.name || user.name;
    user.phone = req.body.phone || user.phone;
    if (req.body.email && req.body.email !== user.email) {
      const exists = await User.findOne({ email: req.body.email.toLowerCase() });
      if (exists) return res.status(400).json({ message: 'Email already in use' });
      user.email = req.body.email.toLowerCase();
    }
    if (req.body.password) {
      if (req.body.password.length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters' });
      }
      user.password = req.body.password;
    }
    const updated = await user.save();
    return res.json({
      ...sanitizeUser(updated),
      token: generateToken(updated._id),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// POST /api/auth/address
export const addAddress = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const { fullName, phone, email, line1, line2, city, state, pincode, label, isDefault } = req.body;
    if (!fullName || !phone || !line1 || !city || !state || !pincode) {
      return res.status(400).json({ message: 'Please fill all required address fields' });
    }
    if (isDefault) {
      user.addresses.forEach((a) => { a.isDefault = false; });
    }
    user.addresses.push({ fullName, phone, email, line1, line2, city, state, pincode, label: label || 'Home', isDefault: !!isDefault });
    // If it's the first address, make it default
    if (user.addresses.length === 1) user.addresses[0].isDefault = true;
    await user.save();
    return res.status(201).json(sanitizeUser(user).addresses);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// PUT /api/auth/address/:addressId
export const updateAddress = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const addr = user.addresses.id(req.params.addressId);
    if (!addr) return res.status(404).json({ message: 'Address not found' });
    const fields = ['fullName', 'phone', 'email', 'line1', 'line2', 'city', 'state', 'pincode', 'label'];
    fields.forEach((f) => { if (req.body[f] !== undefined) addr[f] = req.body[f]; });
    if (req.body.isDefault) {
      user.addresses.forEach((a) => { a.isDefault = false; });
      addr.isDefault = true;
    }
    await user.save();
    return res.json(sanitizeUser(user).addresses);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// DELETE /api/auth/address/:addressId
export const deleteAddress = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const addr = user.addresses.id(req.params.addressId);
    if (!addr) return res.status(404).json({ message: 'Address not found' });
    const wasDefault = addr.isDefault;
    addr.deleteOne();
    if (wasDefault && user.addresses.length > 0) {
      user.addresses[0].isDefault = true;
    }
    await user.save();
    return res.json(sanitizeUser(user).addresses);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
