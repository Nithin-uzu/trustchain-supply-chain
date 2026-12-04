# TrustChain – Smart Supply Chain Provenance & Compliance Verification

**TrustChain** is a web-based supply-chain verification platform designed to improve product authenticity, transparency, traceability and regulatory compliance while protecting confidential supplier information.

## 🚀 Project Overview

Modern manufacturers depend on multiple suppliers to obtain components. Tracking component origins, verifying suppliers and ensuring regulatory compliance can be difficult.

TrustChain addresses these challenges by providing a centralized platform to track products throughout their supply chain, verify supplier credentials, maintain tamper-evident transaction records and demonstrate privacy-preserving compliance verification.

## ✨ Key Features

- **Dashboard:** Monitor suppliers, products, verification statistics and suspicious activities.
- **Supplier Management:** Register, manage and verify suppliers.
- **Product Registration:** Register electronic products and their components.
- **Supply Chain Tracking:** Track components from suppliers to final manufacturers.
- **Zero-Knowledge Verification:** Demonstrate compliance verification without exposing confidential supplier information.
- **Provenance Ledger:** Maintain transaction records using SHA-256 hash chaining.
- **Counterfeit Detection:** Identify duplicate component IDs, unapproved suppliers and suspicious records.
- **QR Code Verification:** Generate QR codes for product identification and public verification.
- **Compliance Reports:** View and export compliance information.
- **Role-Based Access:** Separate Admin, Supplier and Manufacturer functionality.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend development |
| TypeScript | Type-safe development |
| Tailwind CSS | User interface styling |
| Vite | Development and build tool |
| Web Crypto API | SHA-256 hashing |
| localStorage | Local data persistence |
| Recharts | Interactive charts |
| Lucide React | Icons |
| QR Code Library | Product QR generation |

## 🔄 Application Workflow

1. Suppliers register their companies and components.
2. Administrators verify supplier credentials.
3. Manufacturers register products using supplied components.
4. The application records supply-chain transactions.
5. Compliance verification checks product requirements.
6. The provenance ledger maintains hash-linked records.
7. Users can verify products through their unique QR codes.

## 🔐 Security and Verification

TrustChain uses SHA-256 hash chaining to demonstrate tamper detection in supply-chain records.

The Zero-Knowledge Verification module is an educational simulation unless actual cryptographic zero-knowledge proof generation is separately implemented.

The application uses demo data and browser-based storage in its current prototype.

## 💻 Getting Started

### Prerequisites
- Node.js
- npm

### Installation

Clone the repository:

```bash
git clone https://github.com/Nithin-uzu/trustchain-supply-chain.git
```

Navigate to the project directory:

```bash
cd trustchain-supply-chain
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

## 🎯 Project Objective

To develop a transparent and verifiable supply-chain platform that improves product authenticity, supplier accountability, privacy and regulatory compliance.

## 👨‍💻 Project Information

**Project Name:** TrustChain

**Domain:** Web Application Development, Supply Chain Management and Data Security

**Repository:** https://github.com/Nithin-uzu/trustchain-supply-chain

---

*TrustChain – Building Trust Through Verifiable Supply Chains.*
