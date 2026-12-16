ALTER TABLE public.contact_messages
  ADD COLUMN IF NOT EXISTS enquiry_type text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

UPDATE public.contact_messages
SET enquiry_type = interest
WHERE enquiry_type IS NULL
  AND interest IS NOT NULL;
