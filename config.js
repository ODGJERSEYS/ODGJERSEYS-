/*
  ODG JERSEYS – site configuration
  --------------------------------
  Paste YOUR Supabase project values below (Supabase dashboard → Project Settings → API).

  • SUPABASE_URL       – "Project URL"
  • SUPABASE_ANON_KEY  – the "anon" / "publishable" key. This key is meant to be public;
                         your data is protected by the Row Level Security policies in
                         supabase/schema.sql.
  • NEVER paste the "service_role" / "secret" key anywhere in this project.

  While both values are empty the site runs in DEMO MODE: sample data is stored in the
  visitor's own browser only, so you can try the storefront and admin without a database.
*/
window.ODG_CONFIG = {
  SUPABASE_URL: "https://ymlmwlizxhhbzcbpgtvf.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InltbG13bGl6eGhoYnpjYnBndHZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzMzc3NDksImV4cCI6MjExMTkxMzc0OX0.MCEGfhOg371R2uofDFu82HFahrF1AZMeEs9kZve7Hgw",

  // Your live domain, no trailing slash (used for SEO tags), e.g. "https://odgjerseys.com"
  SITE_URL: "https://www.odgjerseys.com.ng"
};
