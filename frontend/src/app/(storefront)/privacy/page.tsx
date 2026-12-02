const sections: [string, string][] = [
  ["Who we are", "BigMax Hub (bigmaxhub.com) sells laptops, computers and tech gadgets in Ghana. We are the data controller for the information described below."],
  ["What we collect", "Your name, phone number, delivery address, optional email, the product you enquire about or buy, payment status (we never see or store your MoMo PIN or card number), and the campaign or reseller link that brought you to us."],
  ["Why we use it", "To process and deliver orders, reply to your WhatsApp enquiries, track which video or partner referred you so we can pay commissions fairly, prevent fraud, and meet legal obligations."],
  ["How attribution works", "When you open a campaign or reseller link we save a small first-party cookie for 30 days that records the video or partner code. It does not identify you personally until you place an order or send an enquiry."],
  ["Payments", "Payments are processed by Paystack. Mobile money and card details are handled by Paystack and your provider, not by BigMax Hub."],
  ["Who we share it with", "Delivery partners, our payment processor, and approved resellers (only anonymised order status for orders they referred). We do not sell your data."],
  ["Your rights", "Under the Data Protection Act, 2012 (Act 843) you may ask to access, correct or delete your personal data, and withdraw consent at any time, by contacting us on WhatsApp Business."],
  ["Retention and security", "We keep order records for as long as needed for warranty, accounting and legal purposes, and protect data with access controls and an audit log of staff changes."],
];

export default function Privacy() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-2xl">Privacy Notice</h1>
      <p className="mt-1 text-sm text-slate-600">Ghana Data Protection Act, 2012 (Act 843). Draft: have it reviewed against your Data Protection Commission registration before launch.</p>
      {sections.map(([h, t]) => (
        <section key={h} className="mt-6">
          <h2 className="text-lg">{h}</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-700">{t}</p>
        </section>
      ))}
    </main>
  );
}