const mongoose = require("mongoose");
const CaseSchema = require("./case.model");

const CalendarEventSchema = new mongoose.Schema(
    {
        title: String,
        organization_id: String,
        type: {
            type: String,
            enum: ["meeting", "hearing", "reminder", "task"],
        },
        start_date: Date,
        end_date: Date,
        all_day: Boolean,
        location: String,
        case_id: CaseSchema,
    },
    {
        collection: "calender-data",
    }
);

module.exports = mongoose.model("CalendarEvent", CalendarEventSchema);