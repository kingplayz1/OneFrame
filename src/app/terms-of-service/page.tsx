import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | OneFrame Studios",
  description: "OneFrame Studios Terms of Service. These terms govern your use of our website and services. Please read these terms carefully before using our platform.",
  keywords: [
    "terms of service", "terms and conditions", "website terms", "online terms",
    "terms of use", "user agreement", "oneframe studios terms",
    "video editing terms", "service terms"
  ],
  authors: [{ name: "OneFrame Studios" }],
  publisher: "OneFrame Studios",
};

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-[#030303] text-foreground p-8 md:p-12">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl md:text-4xl font-black mb-8 tracking-tighter text-white">
          Terms of Service
        </h1>

        <p className="text-lg text-gray-400 mb-6">
          Last updated: December 9, 2026
        </p>

        <h2 className="text-2xl font-black mb-6 text-white border-b pb-4 border-brand-accent/30">
          Acceptance of Terms
        </h2>
        <p className="text-gray-300 mb-6">
          By accessing or using the OneFrame Studios website ("Site"), you agree to be bound by these Terms of Service, all applicable laws and regulations, and agree that you are compliant with any applicable local laws. If you disagree with any part of these terms, you may not use this site.
        </p>

        <h2 className="text-2xl font-black mb-6 text-white border-b pb-4 border-brand-accent/30">
          Use Licence
        </h2>
        <ol className="list-decimal list-inside text-gray-300 space-y-2">
          <li>
            Permission is granted to temporarily download one copy of the materials (information or software) on OneFrame Studios' website for personal, non-commercial transitory viewing only.
          </li>
          <li>
            This grant implies the temporary suspension of these materials. You may not:
            <ul className="list-disc list-inside text-gray-300 pl-4">
              <li>Modify or copy the materials;</li>
              <li>Use the materials for any commercial purpose, or for any public display (commercial or non-commercial);</li>
              <li>Attempt to reverse engineer any software contained on OneFrame Studios' website;</li>
              <li>Remove any copyright or other proprietary notations from the materials; or</li>
              <li>Transfer the materials to another person or "mirror" the materials on any other server.</li>
            </ul>
          </li>
          <li>
            The materials on OneFrame Studios' website are protected by copyright and trademark law.
          </li>
        </ol>

        <h2 className="text-2xl font-black mb-6 text-white border-b pb-4 border-brand-accent/30">
          Disclaimer
        </h2>
        <p className="text-gray-300 mb-6">
          <strong>1. Limited Warranty:</strong> The materials on OneFrame Studios' website are provided "as is". OneFrame Studios makes no warranties, expressed or implied, and hereby disclaims and negates all other warranties, including without limitation, implied warranties or conditions of merchantability, fitness for a particular purpose, or non-infringement of intellectual property.
        </p>
        <p className="text-gray-300 mb-6">
          <strong>2. Limitations:</strong> OneFrame Studios does not warrant that the materials on its website are accurate, complete, or current. OneFrame Studios may make changes to the materials contained on its website at any time without notice. OneFrame Studios does not make any commitment to update the materials.
        </p>

        <h2 className="text-2xl font-black mb-6 text-white border-b pb-4 border-brand-accent/30">
          Limitations
        </h2>
        <p className="text-gray-300 mb-6">
          <strong>1. No Guarantee of Results:</strong> Services described on the website are provided "as is" and OneFrame Studios does not guarantee specific results, outcomes, or improvements from using its services.
        </p>
        <p className="text-gray-300 mb-6">
          <strong>2. User Conduct:</strong> You are responsible for any content you submit, post, or display on the website. You agree not to submit, post, or display any content that is libelous, defamatory, obscene, abusive, hateful, or otherwise offensive.
        </p>

        <h2 className="text-2xl font-black mb-6 text-white border-b pb-4 border-brand-accent/30">
          Intellectual Property
        </h2>
        <p className="text-gray-300 mb-6">
          All content included on the website, such as text, graphics, logos, button icons, images, audio clips, digital downloads, data compilations, and software, is the property of OneFrame Studios or its content suppliers and is protected by international copyright laws. The compilation of all content on the website is the exclusive property of OneFrame Studios and is protected by international copyright laws.
        </p>

        <h2 className="text-2xl font-black mb-6 text-white border-b pb-4 border-brand-accent/30">
          Links To Third-Party Websites
        </h2>
        <p className="text-gray-300 mb-6">
          We have not reviewed all of the sites linked to our internet website and are not responsible for the content of such linked sites. The presence of any link does not imply endorsement by OneFrame Studios of the site. Use of such linked websites is at the user's own risk.
        </p>

        <h2 className="text-2xl font-black mb-6 text-white border-b pb-4 border-brand-accent/30">
          Modifications
        </h2>
        <p className="text-gray-300 mb-6">
          OneFrame Studios may revise these terms of service at any time without prior notice. By using this website, you agree to be bound by the then-current version of these Terms of Service. You should periodically review this page to ensure you are aware of any changes.
        </p>

        <h2 className="text-2xl font-black mb-6 text-white border-b pb-4 border-brand-accent/30">
          Contact Us
        </h2>
        <p className="text-gray-300 mb-6">
          If you have any questions about these Terms of Service, please contact us at:
        </p>
        <p className="text-brand-accent font-medium">
          info@oneframestudios.com
        </p>
      </div>
    </div>
  );
}