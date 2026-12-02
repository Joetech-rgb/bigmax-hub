# BigMax Hub

Omnichannel commerce, CRM and reseller platform for a Ghanaian laptop and gadget retailer.

**Stack:** Django, Django REST Framework, JWT, SQLite (PostgreSQL for production), Next.js (App Router), Tailwind CSS, Recharts, Paystack (test mode).

## Features
- Storefront: catalogue, product gallery with storage and colour options, cart, guest checkout, order tracking, wholesale bulk tiers
- Payments: Paystack mobile money (MTN, Telecel, AT) and card, webhook signature check, amount verification, idempotent paid handling
- Pricing is computed on the server: promotions, promo codes and delivery fees
- Attribution: tracked campaign links and reseller referral codes (30-day cookie), lead CRM, WhatsApp lead capture
- Reseller portal: approval-gated, wholesale prices, referral kit, commission ledger
- Admin: role-based access (owner, sales agent, inventory manager), campaigns, promotions, leads, orders, products with photo upload, reports with CSV/Excel export, immutable audit log

## Run locally
```
# backend
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python manage.py migrate
python manage.py seed_demo
python manage.py create_logins      # prints demo passwords once
python manage.py runserver

# frontend (second terminal)
cd frontend
npm install
copy .env.example .env.local
npm run dev
```
Open http://localhost:3000. Staff login: /admin/login. Partner login: /reseller/login.

## Notes
Built with AI assistance (Claude). Demo data only: ratings and wholesale prices are placeholders. Paystack runs in test mode.