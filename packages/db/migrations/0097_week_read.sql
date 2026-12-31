ALTER TABLE destination_metric_pulls ADD COLUMN week_read_at timestamptz;

UPDATE destination_metric_pulls r SET week_read_at = s.observed_at
  FROM (
    SELECT d.workspace_id, d.id,
           CASE WHEN bool_or(m.metric = 'views' AND m.value IS NOT NULL)
             THEN min(m.observed_at) FILTER (WHERE m.metric = 'views' AND m.value IS NOT NULL AND m.observed_at >= d.published_at + interval '168 hours')
             ELSE min(m.observed_at) FILTER (WHERE m.observed_at >= d.published_at + interval '168 hours')
           END AS observed_at
      FROM post_destinations d
      JOIN post_metric_snapshots m ON m.workspace_id = d.workspace_id AND m.destination_id = d.id
     WHERE m.observed_at <= d.published_at + interval '192 hours'
     GROUP BY d.workspace_id, d.id
  ) s
 WHERE r.workspace_id = s.workspace_id AND r.destination_id = s.id AND s.observed_at IS NOT NULL;
