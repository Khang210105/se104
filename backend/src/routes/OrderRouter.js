const express = require("express");
const router = express.Router();
const OrderController = require('../controllers/OrderController')
const { authMiddleware, authTokenMiddleware, authUserMiddleware } = require('../middleware/authMiddleware')

router.post('/create', authTokenMiddleware, OrderController.createOrder)
router.get('/get-all-order/:id', authUserMiddleware, OrderController.getDetailsAllOrder)
router.get('/get-details-order/:id', authTokenMiddleware, OrderController.getDetailsOrder)
router.delete('/cancel-order/:id', authTokenMiddleware, OrderController.cancelOrderDetails)
router.get('/get-all-order', authMiddleware, OrderController.getAllOrders)

module.exports = router