const errorHandler = (err, req, res, next) => {
    if (err.name === 'MulterError') {
        return res.status(400).json({ success: false, message: err.message });
    }

    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ success: false, message: 'Invalid JSON payload' });
    }

    const statusCode = err.statusCode || 500;
    const message = err.message || 'Internal Server Error';

    if (process.env.NODE_ENV !== 'production') {
        console.error(err.stack);
    }

    res.status(statusCode).json({
        success: false,
        message
    });
};

module.exports = errorHandler;
