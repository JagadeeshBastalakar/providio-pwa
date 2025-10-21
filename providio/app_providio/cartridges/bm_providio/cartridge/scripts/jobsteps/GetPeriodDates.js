/* eslint-disable no-undef */
'use strict';

var dwsystem = require('dw/system');
var Site = dwsystem.Site;

var dwutil = require('dw/util');
var Calendar = dwutil.Calendar;

/**
 * @param {date} date date
 * @returns {dw.system.calendar} returns calendar
 */
function getCalendarInCurrentSystemTimeZone(date) {
    var timeZone = Site.getCurrent().getTimezone();
    var calendar = new Calendar();

    // set time zone
    calendar.setTimeZone(timeZone);

    // set date
    if (date) {
        calendar.setTime(new Date(date));
    } else {
        calendar.setTime(new Date());
    }

    return calendar;
}

/**
 * @param {Object} args args
 * @returns {Array} Returns array of from and to date
 */
function getPeriodDates(args) {
    var dateFrom = args.DateFrom;
    var dateTo = args.DateTo;
    var rangeType = args.RangeType;
    var hours = args.Hours;
    var days = args.Days;
    var from,
        to,
        calendar;

    switch (rangeType) {
        case 'Date Range':
            if (empty(dateFrom) || empty(dateTo)) {
                throw new Error('One of the required parameters "DateFrom" or "DateTo" not specified! ');
            } else {
                var toFormatedDate = getCalendarInCurrentSystemTimeZone(dateTo);
                toFormatedDate.add(Calendar.DAY_OF_YEAR, 1);
                toFormatedDate.add(Calendar.SECOND, 1 * (-1));

                to = toFormatedDate.getTime();
                from = getCalendarInCurrentSystemTimeZone(dateFrom).getTime();
            }
            break;
        case 'Last X Days':
            if (empty(days)) {
                throw new Error('Required parameter "Days" not specified!');
            } else {
                calendar = getCalendarInCurrentSystemTimeZone();
                calendar.set(Calendar.HOUR_OF_DAY, 0);
                calendar.set(Calendar.MINUTE, 0);
                calendar.set(Calendar.SECOND, 0);
                to = calendar.getTime();
                // go 1 day back
                calendar.add(Calendar.DAY_OF_YEAR, parseInt(days, 10) * (-1));
                from = calendar.getTime();
            }
            break;
        case 'Last X hours':
            if (empty(hours)) {
                throw new Error('Required parameter "Hours" not specified!');
            } else {
                calendar = getCalendarInCurrentSystemTimeZone();
                to = calendar.getTime();
                // go 'x' hours back
                calendar.add(Calendar.HOUR_OF_DAY, parseInt(hours, 10) * (-1));
                from = calendar.getTime();
            }
            break;
        default:
            calendar = getCalendarInCurrentSystemTimeZone();
            to = calendar.getTime();
            // go '1' hours back
            calendar.add(Calendar.HOUR_OF_DAY, -1);
            from = calendar.getTime();
            break;
    }

    return [from, to];
}

module.exports = {
    get: getPeriodDates
};
