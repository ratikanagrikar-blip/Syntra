// src/routes/userRoutes.js
const express = require('express');
const router  = express.Router();
const { v4: uuidv4 } = require('uuid');

// In-memory user store (replace with DB in production)
let USERS = [
  {
    id: 'u1', name: 'Ananya', email: 'ananya@example.com',
    womenMode: true, language: 'en',
    stats: { tripsTaken: 32, co2Saved: 12, moneySaved: 1250 },
    emergencyContacts: [
      { name: 'Riya', phone: '+91-9XXXXXXXX1', relation: 'Friend' },
      { name: 'Mom',  phone: '+91-9XXXXXXXX2', relation: 'Family' },
    ],
    badges: ['eco-warrior', 'safety-first'],
    travelHistory: [
      { from: 'Home', to: 'College', modes: ['metro', 'auto'], cost: 45, date: '2025-10-14' },
      { from: 'College', to: 'Internship', modes: ['bus'], cost: 15, date: '2025-10-12' },
    ],
  },
];

// GET /api/users/:id
router.get('/:id', (req, res) => {
  const user = USERS.find(u => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ success: true, data: user });
});

// PATCH /api/users/:id/preferences
router.patch('/:id/preferences', (req, res) => {
  const user = USERS.find(u => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const { womenMode, language } = req.body;
  if (womenMode !== undefined) user.womenMode = womenMode;
  if (language)                user.language  = language;
  res.json({ success: true, data: { womenMode: user.womenMode, language: user.language } });
});

// POST /api/users/:id/emergency-contacts
router.post('/:id/emergency-contacts', (req, res) => {
  const user = USERS.find(u => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const contact = { id: uuidv4(), ...req.body };
  user.emergencyContacts.push(contact);
  res.status(201).json({ success: true, data: contact });
});

// DELETE /api/users/:id/emergency-contacts/:contactId
router.delete('/:id/emergency-contacts/:contactId', (req, res) => {
  const user = USERS.find(u => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  user.emergencyContacts = user.emergencyContacts.filter(c => c.id !== req.params.contactId);
  res.json({ success: true });
});

// GET /api/users/:id/history
router.get('/:id/history', (req, res) => {
  const user = USERS.find(u => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ success: true, data: user.travelHistory });
});

// POST /api/users/:id/history
router.post('/:id/history', (req, res) => {
  const user = USERS.find(u => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const trip = { id: uuidv4(), date: new Date().toISOString().split('T')[0], ...req.body };
  user.travelHistory.unshift(trip);
  // Update stats
  user.stats.tripsTaken += 1;
  if (trip.co2Saved) user.stats.co2Saved += trip.co2Saved;
  if (trip.moneySaved) user.stats.moneySaved += trip.moneySaved;
  res.status(201).json({ success: true, data: trip });
});

module.exports = router;
