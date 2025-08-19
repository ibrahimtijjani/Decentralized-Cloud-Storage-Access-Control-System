# Decentralized Cloud Storage Access Control System

A universal access control layer for cloud storage that works across both decentralized networks (like Storj) and traditional cloud providers (like AWS S3). The system leverages blockchain technology to create a single, secure, and auditable source of truth for file and folder permissions.

## Overview

This project provides a blockchain-based permission management system that allows users to:

- **Unified Access Control**: Manage file and folder permissions across multiple storage providers through a single interface
- **BNS Identity Integration**: Use Bitcoin Name System (BNS) identities for authentication and access management
- **Immutable Audit Trail**: All permission changes are recorded as transactions on the Bitcoin-settled Stacks blockchain
- **Cross-Provider Compatibility**: Works seamlessly with both decentralized (Storj) and traditional (AWS S3) storage providers
- **Granular Permissions**: Support for read, write, and admin permission levels

## Architecture

The system follows a layered architecture with these core components:

- **Smart Contract Layer**: Clarity contracts managing ACLs on Stacks blockchain
- **Access Control Engine**: Permission validation and enforcement logic
- **Storage Abstraction Layer**: Unified interface for multiple storage providers
- **BNS Identity Service**: User authentication and identity management
- **API Gateway**: RESTful interface for client applications
- **Audit Service**: Blockchain-based audit trail management

## Key Features

### 🔐 Blockchain-Based Security

- All permissions stored on Stacks blockchain for immutability
- No single point of failure for access control
- Cryptographic verification of all access attempts

### 🌐 Multi-Provider Support

- Unified interface for Storj, AWS S3, and other storage providers
- Consistent permission management regardless of storage backend
- Easy migration between providers while maintaining access controls

### 👤 BNS Identity Integration

- Seamless authentication using Bitcoin Name System
- Decentralized identity management
- No need for traditional username/password systems

### 📊 Complete Audit Trail

- Every permission change recorded on blockchain
- Immutable history of all access control modifications
- Compliance-ready audit logs with timestamps and user identities

### 🎯 Granular Permissions

- **Read**: View and download files
- **Write**: Modify and upload files
- **Admin**: Full control including permission management

## Technology Stack

- **Blockchain**: Stacks blockchain with Clarity smart contracts
- **Identity**: Bitcoin Name System (BNS)
- **Testing**: Vitest with Clarinet SDK
- **Language**: TypeScript/JavaScript
- **Storage**: Multi-provider abstraction (Storj, AWS S3, etc.)


## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v16 or higher)
- [Clarinet](https://github.com/hirosystems/clarinet) for Stacks development
- [Git](https://git-scm.com/)

### Installation

1. Clone the repository:

```bash
git clone <repository-url>
cd Decentralized-Cloud-Storage-Access-Control-System
```

2. Install dependencies:

```bash
npm install
```

3. Verify Clarinet installation:

```bash
clarinet --version
```

### Development

#### Running Tests

```bash
# Run all tests
npm test

# Run tests with coverage and cost analysis
npm run test:report

# Watch mode for continuous testing
npm run test:watch
```

#### Smart Contract Development

The project uses Clarinet for smart contract development. Key commands:

```bash
# Check contract syntax
clarinet check

# Start local development environment
clarinet integrate

# Deploy to testnet
clarinet deploy --testnet
```


### Next Steps

1. Implement Clarity smart contracts for access control
2. Build storage abstraction layer
3. Create API gateway and access control engine
4. Integrate BNS identity service
5. Develop client applications

## API Overview

The system will provide RESTful APIs for:

### Resource Management

- `POST /api/v1/resources` - Create new resource
- `GET /api/v1/resources/:id` - Get resource metadata
- `PUT /api/v1/resources/:id/content` - Upload/update content
- `GET /api/v1/resources/:id/content` - Download content
- `DELETE /api/v1/resources/:id` - Delete resource

### Permission Management

- `POST /api/v1/resources/:id/permissions` - Grant access
- `DELETE /api/v1/resources/:id/permissions/:user` - Revoke access
- `GET /api/v1/resources/:id/permissions` - List permissions

### Audit and User Management

- `GET /api/v1/audit/:resource` - Get audit trail
- `GET /api/v1/user/:address/resources` - List user's accessible resources

## Security Considerations

- **Fail-Safe Design**: System denies access when blockchain is unavailable
- **Input Validation**: All addresses and resource IDs are validated
- **Encryption**: Data encrypted at rest and in transit
- **Rate Limiting**: API endpoints protected against abuse
- **Smart Contract Security**: Comprehensive testing and auditing

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Testing Strategy

The project employs comprehensive testing at multiple levels:

- **Unit Tests**: Individual component testing
- **Integration Tests**: Blockchain and storage provider integration
- **End-to-End Tests**: Complete workflow validation
- **Security Tests**: Penetration testing and vulnerability assessment
- **Performance Tests**: Load testing and gas optimization

## License

This project is licensed under the ISC License - see the LICENSE file for details.

## Support

For questions, issues, or contributions, please:

1. Check existing issues in the repository
2. Create a new issue with detailed description
3. Join our community discussions

---

**Note**: This project is under active development. The smart contracts and implementation are not yet complete.
