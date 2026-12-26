/// Whether [a] and [b] lie on one day of the calendar.
bool isSameDay(DateTime? a, DateTime b) =>
    a != null && a.year == b.year && a.month == b.month && a.day == b.day;
