const mongoose = require('mongoose');

const logSchema = new mongoose.Schema({
  person: { type: String, required: true },
  quantity: { type: Number, required: true, default: 1 },
  date: { type: String, required: true },
});

const componentSchema = new mongoose.Schema({
  id: { type: String, required: true },
  name: { type: String, required: true },
  price: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
  inUse: { type: Number, default: 0 },
  logs: { type: [logSchema], default: [] },
});

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true },
  notes: { type: String, default: '' },
  color: { type: String, default: '#38bdf8' },
  userId: { type: String, required: true },
  components: { type: [componentSchema], default: [] },
});

module.exports = mongoose.model('Category', categorySchema);
