import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | OneFrame Studios",
  description: "OneFrame Studios Privacy Policy. Learn how we collect, use, disclose, and safeguard your information when you visit our website or use our services.",
  keywords: [
    "privacy policy", "data protection", "privacy terms", "online privacy",
    "website privacy policy", "user data", "privacy statement",
    "oneframe studios privacy", "video editing privacy"
  ],
  authors: [{ name: "OneFrame Studios" }],
  publisher: "OneFrame Studios",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#030303] text-foreground p-8 md:p-12">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl md:text-4xl font-black mb-8 tracking-tighter text-white">
          Privacy Policy
        </h1>

        <p className="text-lg text-gray-400 mb-6">
          Last updated: December 9, 2026
        </p>

        <h2 className="text-2xl font-black mb-6 text-white border-b pb-4 border-brand-accent/30">
          Information We Collect
        </h2>
        <ul className="list-disc list-inside text-gray-300 space-y-2">
          <li>
            <strong>Personal Information:</strong> Name, email address, phone number, and other details voluntarily provided when contacting us via the contact form or signing up for services.
          </li>
          <li>
            <strong>Usage Data:</strong> Information about how you access and use our website, including page views, time spent, and referral sources via analytics.
          </li>
          <li>
            <strong>Cookies & Tracking:</strong> Standard cookie data for session management, preference retention, and performance analysis.
          </li>
        </ul>

        <h2 className="text-2xl font-black mb-6 text-white border-b pb-4 border-brand-accent/30">
          How We Use Your Information
        </h2>
        <ul className="list-disc list-inside text-gray-300 space-y-2">
          <li>To provide, maintain, and improve our video editing services.</li>
          <li>To process requests, inquiries, and bookings made through the website.</li>
          <li>To personalize your experience and deliver relevant content.</li>
          <li>To comply with legal obligations and protect our rights.</li>
        </ul>

        <h2 className="text-2xl font-black mb-6 text-white border-b pb-4 border-brand-accent/30">
          Third-Party Sharing
        </h2>
        <p className="text-gray-300 mb-6">
          We may share information with trusted third parties who help us operate our website, conduct our business, or serve our users, provided those parties agree to keep this information confidential.
        </p>

        <h2 className="text-2xl font-black mb-6 text-white border-b pb-4 border-brand-accent/30">
          Data Security
        </h2>
        <p className="text-gray-300 mb-6">
          We implement appropriate data security measures to protect your personal information from unauthorized access, alteration, disclosure, or destruction.
        </p>

        <h2 className="text-2xl font-black mb-6 text-white border-b pb-4 border-brand-accent/30">
          Your Rights
        </h2>
        <ul className="list-disc list-inside text-gray-300 space-y-2">
          <li>Access: You may request a copy of your personal data.</li>
          <li>Correction: You may request correction of inaccurate data.</li>
          <li>Deletion: You may request deletion of your personal data.</li>
          <li>Objection: You may object to processing of your personal data.</li>
        </ul>

        <h2 className="text-2xl font-black mb-6 text-white border-b pb-4 border-brand-accent/30">
          Links to Third-Party Sites
        </h2>
        <p className="text-gray-300 mb-6">
          Our website may contain links to third-party sites or services that are not owned or controlled by OneFrame Studios. We are not responsible for the privacy practices of third-party sites. We encourage you to read the privacy policy of every site you visit.
        </p>

        <h2 className="text-2xl font-black mb-6 text-white border-b pb-4 border-brand-accent/30">
          Children's Privacy
        </h2>
        <p className="text-gray-300 mb-6">
          Our website does not address anyone under the age of 13. We do not knowingly collect personal identifiable information from children under 13. If you are a parent or guardian and you are aware that your child has provided us with personal data, please contact us.
        </p>

        <h2 className="text-2xl font-black mb-6 text-white border-b pb-4 border-brand-accent/30">
          Contact Us
        </h2>
        <p className="text-gray-300 mb-6">
          If you have questions or suggestions about our Privacy Policy, please contact us at:
        </p>
        <p className="text-brand-accent font-medium">
          info@oneframestudios.com
        </p>
      </div>
    </div>
  );
}