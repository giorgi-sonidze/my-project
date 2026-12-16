require('dotenv').config();
const express = require('express');
const path = require('path');

const newsRoutes = require('./src/routes/news.routes');
const pageRoutes = require('./src/routes/page.routes');
const errorHandler = require('./src/middlewares/error.middleware');

const app = express();
const PORT = process.env.PORT || 5000;
const authRoutes = require('./src/routes/auth.routes');


app.use(express.json());

// EJS Configuration
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'frontend', 'views'));

// Static Files
app.use('/assets', express.static(
  path.join(__dirname, 'frontend', 'public')
));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/news', newsRoutes);
app.use('/', pageRoutes);

// Centralized Error Handler (ყოველთვის route-ების შემდეგ!)
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`სერვერი გაეშვა მისამართზე: http://localhost:${PORT}`);
});