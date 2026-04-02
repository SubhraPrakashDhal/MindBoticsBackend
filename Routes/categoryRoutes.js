const express = require('express');
const Category = require('../model/Category');
const authenticate = require('../middleware/authMiddleware');

const router = express.Router();

// List categories (optionally by userId query)
router.get('/', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;
    const categories = await Category.find({
      $or: [
        { userId: userId },
        { userId: userId.toString() }
      ]
    });
    res.json(categories);
  } catch (error) {
    console.error('/categories GET error', error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;
    const category = await Category.findOne({
      _id: req.params.id,
      $or: [
        { userId: userId },
        { userId: userId.toString() }
      ]
    });
    if (!category) return res.status(404).json({ message: 'Category not found' });
    res.json(category);
  } catch (error) {
    console.error('/categories/:id GET error', error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/', authenticate, async (req, res) => {
  try {
    const { name, notes, color, components } = req.body;
    const category = new Category({ name, notes, color, userId: req.user.id, components: components || [] });
    await category.save();
    res.status(201).json(category);
  } catch (error) {
    console.error('/categories POST error', error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.patch('/:id', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;
    const updated = await Category.findOneAndUpdate(
      {
        _id: req.params.id,
        $or: [
          { userId: userId },
          { userId: userId.toString() }
        ]
      },
      req.body,
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ message: 'Category not found' });
    res.json(updated);
  } catch (error) {
    console.error('/categories/:id PATCH error', error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.delete('/:id', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;
    const deleted = await Category.findOneAndDelete({
      _id: req.params.id,
      $or: [
        { userId: userId },
        { userId: userId.toString() }
      ]
    });
    if (!deleted) return res.status(404).json({ message: 'Category not found' });
    res.json({ message: 'Deleted' });
  } catch (error) {
    console.error('/categories/:id DELETE error', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
