ALTER TABLE destination_metric_pulls ADD COLUMN week_read_at timestamptz;

UPDATE destination_metric_pulls r SET week_read_at = s.observed_at
  FROM (
    SELECT d.workspace_id, d.id, min(m.observed_at) AS observed_at
      FROM post_destinations d
      JOIN post_metric_snapshots m ON m.workspace_id = d.workspace_id AND m.destination_id = d.id
     WHERE m.observed_at >= d.published_at + interval '168 hours'
       AND m.observed_at <= d.published_at + interval '192 hours'
     GROUP BY d.workspace_id, d.id
  ) s
 WHERE r.workspace_id = s.workspace_id AND r.destination_id = s.id;
