```javascript
const express = require('express');
const Joi = require('joi');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// API key auth middleware
app.use((req, res, next) => {
  if (req.path === '/health') return next();
  const key = req.headers['x-api-key'];
  if (process.env.API_KEY && (!key || key !== process.env.API_KEY)) {
    return res.status(401).json({ success: false, error: 'Invalid or missing API key' });
  }
  next();
});

// Input validation schema
const expenseSchema = Joi.object({
  amount: Joi.number().required(),
  category: Joi.string().required(),
});

// Budget limits (example values, adjust as needed)
const budgetLimits = {
  housing: 1000,
  transportation: 500,
  food: 800,
  entertainment: 200,
  miscellaneous: 500,
};

// Calculate budget summary
function calculateBudgetSummary(expenses) {
  const categoryTotals = {};
  expenses.forEach((expense) => {
    const { category, amount } = expense;
    categoryTotals[category] = (categoryTotals[category] || 0) + amount;
  });

  const budgetSummary = [];
  Object.keys(categoryTotals).forEach((category) => {
    const total = categoryTotals[category];
    const budgetLimit = budgetLimits[category];
    const overspent = budgetLimit && total > budgetLimit;
    budgetSummary.push({
      category,
      total,
      budgetLimit,
      overspent,
    });
  });

  return budgetSummary;
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ success: true });
});

// Budget summary endpoint
app.post('/budget-summary', (req, res) => {
  try {
    const { expenses } = req.body;
    if (!Array.isArray(expenses)) {
      return res.status(400).json({ success: false, error: 'Expenses must be an array' });
    }

    expenses.forEach((expense) => {
      const { error } = expenseSchema.validate(expense);
      if (error) {
        return res.status(400).json({ success: false, error: error.details[0].message });
      }
    });

    const budgetSummary = calculateBudgetSummary(expenses);
    res.json({ success: true, data: budgetSummary });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
```