const OrderService = require('../services/OrderService');

const createOrder = async (req, res) => {
    try {
        const { paymentMethod, fullName, address, city, phone } = req.body || {}
        if (!paymentMethod || !fullName || !address || !city || phone == null) {
            return res.status(400).json({
                status: 'Error',
                message: 'The input is required',
            });
        }
        const response = await OrderService.createOrder({
            ...req.body,
            user: req.authUser.id,
            isPaid: false,
            paidAt: null,
        });
        return res.status(200).json(response);
    } catch (error) {
        console.error('Failed to create order:', error)
        return res.status(500).json({
            status: 'Error',
            message: 'Internal server error',
        })
    }
}

const getDetailsAllOrder = async (req, res) => {
    try {
        const userId = req.params.id
        if (!userId){
            return res.status(200).json({
                status: 'Error',
                message: 'The user id is required'
            })
        }
        const response = await OrderService.getDetailsAllOrder(req.authUser.id)
        return res.status(200).json(response)
    } catch (error) {
        console.error('Failed to list user orders:', error)
        return res.status(500).json({
            status: 'Error',
            message: 'Internal server error',
        })
    }
}

const getDetailsOrder = async (req, res) => {
    try {
        const orderId = req.params.id
        if (!orderId){
            return res.status(200).json({
                status: 'Error',
                message: 'The user id is required'
            })
        }
        const response = await OrderService.getDetailsOrder(orderId)
        if (response.data && !req.authUser.isAdmin && response.data.user !== req.authUser.id) {
            return res.status(403).json({
                status: 'Error',
                message: 'Not authorized to view this order',
            })
        }
        return res.status(200).json(response)
    } catch (error) {
        console.error('Failed to retrieve order:', error)
        return res.status(500).json({
            status: 'Error',
            message: 'Internal server error',
        })
    }
}

const cancelOrderDetails = async (req, res) => {
    try {
        const orderId = req.params.id
        if (!orderId){
            return res.status(400).json({
                status: 'Error',
                message: 'The user id is required'
            })
        }
        const response = await OrderService.cancelOrderDetails(
            orderId,
            req.authUser.id,
            Boolean(req.authUser.isAdmin),
        )
        if (response.status === 'Error' && response.message.startsWith('Not authorized')) {
            return res.status(403).json(response)
        }
        return res.status(200).json(response)
    } catch (error) {
        console.error('Failed to cancel order:', error)
        return res.status(500).json({
            status: 'Error',
            message: 'Internal server error',
        })
    }
}

const getAllOrders = async (req, res) => {
    try {
        const data = await OrderService.getAllOrders()
        return res.status(200).json(data)
    } catch (error) {
        console.error('Failed to list orders:', error)
        return res.status(500).json({
            status: 'Error',
            message: 'Internal server error',
        })
    }
}

module.exports = {
    createOrder,
    getDetailsAllOrder,
    getDetailsOrder,
    cancelOrderDetails,
    getAllOrders,
}