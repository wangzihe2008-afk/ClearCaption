CREATE TABLE `room_drafts` (
  `room_id` text PRIMARY KEY NOT NULL,
  `text` text NOT NULL,
  `revision` integer NOT NULL,
  `updated` integer NOT NULL
);
