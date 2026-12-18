-- New display role "timeZone": with the hours it decides "Open now" / "Closed" on the home page.
-- Surveys that already map hours and have a field keyed "timeZone" (the seeded one) get it mapped.
UPDATE "Survey" s
SET "cardMapping" = s."cardMapping" || '{"timeZone": "timeZone"}'::jsonb
WHERE s."cardMapping" ? 'hoursStartDay'
  AND NOT s."cardMapping" ? 'timeZone'
  AND EXISTS (SELECT 1 FROM "SurveyField" f WHERE f."surveyId" = s.id AND f.key = 'timeZone');
