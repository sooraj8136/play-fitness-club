/*
# Create PLAY contact submissions

1. New Tables
- `play_contact_submissions`
- `id` (uuid, primary key) — unique submission identifier.
- `name` (text) — visitor name.
- `phone` (text) — visitor phone number.
- `goal` (text) — selected training goal.
- `message` (text) — optional visitor message.
- `created_at` (timestamptz) — submission timestamp.

2. Security
- Enable row level security on the table.
- Allow the public website to insert contact submissions only.
- Do not expose submitted contact data for public reading, editing, or deletion.
- Grant only INSERT access to anonymous and authenticated website roles.

3. Important Notes
- This is a single-tenant, no-sign-in contact form.
- The browser never receives previously submitted contact details.
*/

CREATE TABLE IF NOT EXISTS public.play_contact_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text NOT NULL,
  goal text NOT NULL,
  message text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.play_contact_submissions ENABLE ROW LEVEL SECURITY;

GRANT INSERT ON public.play_contact_submissions TO anon, authenticated;

DROP POLICY IF EXISTS "Public can submit contact requests" ON public.play_contact_submissions;
CREATE POLICY "Public can submit contact requests"
ON public.play_contact_submissions FOR INSERT
TO anon, authenticated
WITH CHECK (
  char_length(name) BETWEEN 2 AND 120
  AND char_length(phone) BETWEEN 5 AND 40
  AND char_length(goal) BETWEEN 2 AND 80
  AND char_length(message) <= 2000
);

DROP POLICY IF EXISTS "Contact requests are not publicly readable" ON public.play_contact_submissions;
CREATE POLICY "Contact requests are not publicly readable"
ON public.play_contact_submissions FOR SELECT
TO anon, authenticated
USING (false);

DROP POLICY IF EXISTS "Contact requests cannot be edited publicly" ON public.play_contact_submissions;
CREATE POLICY "Contact requests cannot be edited publicly"
ON public.play_contact_submissions FOR UPDATE
TO anon, authenticated
USING (false)
WITH CHECK (false);

DROP POLICY IF EXISTS "Contact requests cannot be deleted publicly" ON public.play_contact_submissions;
CREATE POLICY "Contact requests cannot be deleted publicly"
ON public.play_contact_submissions FOR DELETE
TO anon, authenticated
USING (false);