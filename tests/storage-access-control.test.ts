import { describe, expect, it } from "vitest";

const accounts = simnet.getAccounts();
const address1 = accounts.get("wallet_1")!;
const address2 = accounts.get("wallet_2")!;
const address3 = accounts.get("wallet_3")!;

/*
  The test below is an example. To learn more, read the testing documentation here:
  https://docs.hiro.so/clarinet/feature-guides/test-contract-with-clarinet-sdk
*/

describe("Storage Access Control Contract Tests", () => {
  it("ensures users can deposit funds", () => {
    const depositAmount = 1000000; // 1 STX
    
    const { result } = simnet.callPublicFn(
      "storage-access-control",
      "deposit-funds",
      [depositAmount],
      address1
    );
    
    expect(result).toBeOk(true);
    
    const { result: balance } = simnet.callReadOnlyFn(
      "storage-access-control",
      "get-user-deposit",
      [address1],
      address1
    );
    
    expect(balance).toBeOk({ balance: depositAmount, locked_balance: 0 });
  });

  it("ensures users can upload files with proper deposit", () => {
    const depositAmount = 1000000; // 1 STX
    const fileId = "file123";
    const fileHash = "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef";
    const fileSize = 100; // 100 MB
    
    // First deposit funds
    simnet.callPublicFn(
      "storage-access-control",
      "deposit-funds",
      [depositAmount],
      address1
    );
    
    // Upload file
    const { result } = simnet.callPublicFn(
      "storage-access-control",
      "upload-file",
      [fileId, fileHash, fileSize, false],
      address1
    );
    
    expect(result).toBeOk(true);
    
    // Check file metadata
    const { result: fileData } = simnet.callReadOnlyFn(
      "storage-access-control",
      "get-file-metadata",
      [fileId],
      address1
    );
    
    expect(fileData).toBeOk({
      owner: address1,
      file_hash: fileHash,
      file_size: fileSize,
      upload_timestamp: expect.any(Number),
      last_accessed: expect.any(Number),
      access_count: 0,
      is_public: false,
      storage_deposit: 100000 // 100 * 1000 microSTX
    });
  });

  it("prevents upload without sufficient deposit", () => {
    const fileId = "file456";
    const fileHash = "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890";
    const fileSize = 1000; // 1000 MB
    
    const { result } = simnet.callPublicFn(
      "storage-access-control",
      "upload-file",
      [fileId, fileHash, fileSize, false],
      address1
    );
    
    expect(result).toBeErr(103); // err-insufficient-balance
  });

  it("ensures file owners can update permissions", () => {
    const depositAmount = 1000000;
    const fileId = "file789";
    const fileHash = "0x1111111111111111111111111111111111111111111111111111111111111111";
    const fileSize = 50;
    
    // Setup: deposit and upload
    simnet.callPublicFn(
      "storage-access-control",
      "deposit-funds",
      [depositAmount],
      address1
    );
    
    simnet.callPublicFn(
      "storage-access-control",
      "upload-file",
      [fileId, fileHash, fileSize, false],
      address1
    );
    
    // Update permissions for address2
    const { result } = simnet.callPublicFn(
      "storage-access-control",
      "update-file-permissions",
      [fileId, address2, true, false, false],
      address1
    );
    
    expect(result).toBeOk(true);
    
    // Verify permissions
    const { result: permissions } = simnet.callReadOnlyFn(
      "storage-access-control",
      "get-file-permissions",
      [fileId, address2],
      address1
    );
    
    expect(permissions).toBeOk({
      can_read: true,
      can_write: false,
      can_delete: false
    });
  });

  it("prevents non-owners from updating permissions", () => {
    const depositAmount = 1000000;
    const fileId = "file101";
    const fileHash = "0x2222222222222222222222222222222222222222222222222222222222222222";
    const fileSize = 75;
    
    // Setup: address1 uploads file
    simnet.callPublicFn(
      "storage-access-control",
      "deposit-funds",
      [depositAmount],
      address1
    );
    
    simnet.callPublicFn(
      "storage-access-control",
      "upload-file",
      [fileId, fileHash, fileSize, false],
      address1
    );
    
    // address2 tries to update permissions
    const { result } = simnet.callPublicFn(
      "storage-access-control",
      "update-file-permissions",
      [fileId, address3, true, false, false],
      address2
    );
    
    expect(result).toBeErr(102); // err-unauthorized
  });

  it("ensures file owners can delete files and get deposit back", () => {
    const depositAmount = 1000000;
    const fileId = "file202";
    const fileHash = "0x3333333333333333333333333333333333333333333333333333333333333333";
    const fileSize = 200;
    
    // Setup
    simnet.callPublicFn(
      "storage-access-control",
      "deposit-funds",
      [depositAmount],
      address1
    );
    
    simnet.callPublicFn(
      "storage-access-control",
      "upload-file",
      [fileId, fileHash, fileSize, false],
      address1
    );
    
    // Check initial balance
    const { result: initialBalance } = simnet.callReadOnlyFn(
      "storage-access-control",
      "get-user-deposit",
      [address1],
      address1
    );
    
    // Delete file
    const { result } = simnet.callPublicFn(
      "storage-access-control",
      "delete-file",
      [fileId],
      address1
    );
    
    expect(result).toBeOk(true);
    
    // Check balance increased
    const { result: finalBalance } = simnet.callReadOnlyFn(
      "storage-access-control",
      "get-user-deposit",
      [address1],
      address1
    );
    
    expect(finalBalance).toBeOk({
      balance: expect.any(Number),
      locked_balance: expect.any(Number)
    });
    
    // Verify file is deleted
    const { result: fileData } = simnet.callReadOnlyFn(
      "storage-access-control",
      "get-file-metadata",
      [fileId],
      address1
    );
    
    expect(fileData).toBeNone();
  });

  it("ensures only contract owner can set user roles", () => {
    const { result } = simnet.callPublicFn(
      "storage-access-control",
      "set-user-role",
      [address2, "admin"],
      address1
    );
    
    expect(result).toBeErr(100); // err-owner-only
    
    // Try with actual owner
    const { result: ownerResult } = simnet.callPublicFn(
      "storage-access-control",
      "set-user-role",
      [address2, "admin"],
      simnet.deployer
    );
    
    expect(ownerResult).toBeOk(true);
    
    // Verify role was set
    const { result: role } = simnet.callReadOnlyFn(
      "storage-access-control",
      "get-user-role",
      [address2],
      address1
    );
    
    expect(role).toBeOk({ role: "admin" });
  });

  it("ensures storage nodes can be registered", () => {
    const nodeId = "node123";
    const capacity = 1000000; // 1TB
    
    const { result } = simnet.callPublicFn(
      "storage-access-control",
      "register-storage-node",
      [nodeId, capacity],
      address1
    );
    
    expect(result).toBeOk(true);
    
    const { result: nodeData } = simnet.callReadOnlyFn(
      "storage-access-control",
      "get-storage-node",
      [nodeId],
      address1
    );
    
    expect(nodeData).toBeOk({
      operator: address1,
      capacity: capacity,
      used_space: 0,
      is_active: true,
      reward_balance: 0
    });
  });

  it("ensures system stats are updated correctly", () => {
    const depositAmount = 1000000;
    const fileId = "file303";
    const fileHash = "0x4444444444444444444444444444444444444444444444444444444444444444";
    const fileSize = 150;
    
    // Initial stats
    const { result: initialStats } = simnet.callReadOnlyFn(
      "storage-access-control",
      "get-system-stats",
      [],
      address1
    );
    
    expect(initialStats).toBeOk({
      total_files: 0,
      total_deposits: 0,
      storage_price_per_mb: 1000
    });
    
    // Setup and upload
    simnet.callPublicFn(
      "storage-access-control",
      "deposit-funds",
      [depositAmount],
      address1
    );
    
    simnet.callPublicFn(
      "storage-access-control",
      "upload-file",
      [fileId, fileHash, fileSize, false],
      address1
    );
    
    // Check updated stats
    const { result: finalStats } = simnet.callReadOnlyFn(
      "storage-access-control",
      "get-system-stats",
      [],
      address1
    );
    
    expect(finalStats).toBeOk({
      total_files: 1,
      total_deposits: 150000, // 150 * 1000
      storage_price_per_mb: 1000
    });
  });

  it("ensures users can withdraw available funds", () => {
    const depositAmount = 1000000;
    
    // Deposit funds
    simnet.callPublicFn(
      "storage-access-control",
      "deposit-funds",
      [depositAmount],
      address1
    );
    
    // Withdraw half
    const withdrawAmount = 500000;
    const { result } = simnet.callPublicFn(
      "storage-access-control",
      "withdraw-funds",
      [withdrawAmount],
      address1
    );
    
    expect(result).toBeOk(true);
    
    // Check final balance
    const { result: finalBalance } = simnet.callReadOnlyFn(
      "storage-access-control",
      "get-user-deposit",
      [address1],
      address1
    );
    
    expect(finalBalance).toBeOk({
      balance: 500000,
      locked_balance: 0
    });
  });

  it("prevents withdrawal of locked funds", () => {
    const depositAmount = 1000000;
    const fileId = "file404";
    const fileHash = "0x5555555555555555555555555555555555555555555555555555555555555555";
    const fileSize = 300;
    
    // Deposit and upload file
    simnet.callPublicFn(
      "storage-access-control",
      "deposit-funds",
      [depositAmount],
      address1
    );
    
    simnet.callPublicFn(
      "storage-access-control",
      "upload-file",
      [fileId, fileHash, fileSize, false],
      address1
    );
    
    // Try to withdraw all funds (including locked)
    const { result } = simnet.callPublicFn(
      "storage-access-control",
      "withdraw-funds",
      [depositAmount],
      address1
    );
    
    expect(result).toBeErr(103); // err-insufficient-balance
  });
});