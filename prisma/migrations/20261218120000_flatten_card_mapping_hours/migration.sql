-- cardMapping.hours { startDay, endDay, startTime, endTime } becomes four top-level keys,
-- so every display role is one key in the mapping.
UPDATE "Survey"
SET "cardMapping" = ("cardMapping" - 'hours') || jsonb_strip_nulls(jsonb_build_object(
  'hoursStartDay', "cardMapping" -> 'hours' -> 'startDay',
  'hoursEndDay', "cardMapping" -> 'hours' -> 'endDay',
  'hoursStartTime', "cardMapping" -> 'hours' -> 'startTime',
  'hoursEndTime', "cardMapping" -> 'hours' -> 'endTime'
))
WHERE "cardMapping" ? 'hours';
