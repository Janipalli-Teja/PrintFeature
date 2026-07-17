const mongoose = require("mongoose");

const CaseSchema = new mongoose.Schema(
    {
        case_number: {
            type: String,
            required: true,
        },
        title: {
            type: String,
            required: true,
        },
        court_type: {
            type: String,
            required: true,
        },
        court_name: {
            type: String,
            required: true,
        },
        is_deleted: {
            type: Boolean,
            default: false,
        },
        created_at: {
            type: Date,
            required: true,
        },
        updated_at: {
            type: Date,
            required: true,
        },
    },
    {
        _id: false,
        timestamps: false,
    }
);

module.exports = CaseSchema;