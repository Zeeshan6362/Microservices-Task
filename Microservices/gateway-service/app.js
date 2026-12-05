const express = require('express');
const axios = require('axios');
const app = express();
app.use(express.json());
const port = Number(process.env.PORT || 3003);
const userServiceUrl = process.env.USER_SERVICE_URL || 'http://user-service:3000';
const productServiceUrl = process.env.PRODUCT_SERVICE_URL || 'http://product-service:3001';
const orderServiceUrl = process.env.ORDER_SERVICE_URL || 'http://order-service:3002';

app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) {
    console.log(`Gateway ${req.method} ${req.path}`);
  }
  next();
});

app.get('/health', (req, res) => {
  res.json({ status: 'Gateway Service is healthy' });
});

app.get('/api/users', async (req, res) => {
  try {
    const response = await axios.get(`${userServiceUrl}/users`);
    console.log('Gateway forwarded request to user-service');
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ error: 'Error fetching users' });
  }
});

app.get('/api/products', async (req, res) => {
  try {
    const response = await axios.get(`${productServiceUrl}/products`);
    console.log('Gateway forwarded request to product-service');
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ error: 'Error fetching products' });
  }
});

app.get('/api/orders', async (req, res) => {
  try {
    const response = await axios.get(`${orderServiceUrl}/orders`);
    console.log('Gateway forwarded request to order-service');
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ error: 'Error fetching orders' });
  }
});

app.post('/api/orders', async (req, res) => {
  try {
    const response = await axios.post(`${orderServiceUrl}/orders`, req.body);
    console.log('Gateway forwarded order creation to order-service');
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ error: 'Error creating order' });
  }
});

app.listen(port, () => {
  console.log(`Gateway service running on port ${port}`);
});
