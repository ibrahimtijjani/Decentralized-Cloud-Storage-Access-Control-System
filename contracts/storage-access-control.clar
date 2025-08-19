;; Decentralized Cloud Storage Access Control System
;; This contract manages file storage access with role-based permissions and deposit functionality

;; Constants
(define-constant contract-owner tx-sender)
(define-constant err-owner-only (err u100))
(define-constant err-not-found (err u101))
(define-constant err-unauthorized (err u102))
(define-constant err-insufficient-balance (err u103))
(define-constant err-already-exists (err u104))
(define-constant err-invalid-params (err u105))

;; Data Variables
(define-data-var storage-price-per-mb uint u1000) ;; Price in microSTX per MB
(define-data-var total-deposits uint u0)
(define-data-var total-files uint u0)

;; Data Maps
(define-map FileMetadata
    { file-id: (string-ascii 64) }
    {
        owner: principal,
        file-hash: (buff 32),
        file-size: uint,
        upload-timestamp: uint,
        last-accessed: uint,
        access-count: uint,
        is-public: bool,
        storage-deposit: uint
    }
)

(define-map UserRoles
    { user: principal }
    { role: (string-ascii 20) }
)

(define-map FilePermissions
    { file-id: (string-ascii 64), user: principal }
    { can-read: bool, can-write: bool, can-delete: bool }
)

(define-map UserDeposits
    { user: principal }
    { balance: uint, locked-balance: uint }
)

(define-map StorageNodes
    { node-id: (string-ascii 64) }
    {
        operator: principal,
        capacity: uint,
        used-space: uint,
        is-active: bool,
        reward-balance: uint
    }
)

;; Private Functions
(define-private (is-owner (user principal))
    (is-eq user contract-owner)
)

(define-private (has-role (user principal) (role (string-ascii 20)))
    (match (map-get? UserRoles { user: user })
        user-role (is-eq (get role user-role) role)
        false
    )
)

(define-private (can-user-access (file-id (string-ascii 64)) (user principal) (permission-type (string-ascii 10)))
    (let (
        (file-data (map-get? FileMetadata { file-id: file-id }))
        (permissions (map-get? FilePermissions { file-id: file-id, user: user }))
    )
    (match file-data
        file (begin
            (if (is-eq (get owner file) user)
                true
                (match permissions
                    perms (if (is-eq permission-type "read")
                        (get can-read perms)
                        (if (is-eq permission-type "write")
                            (get can-write perms)
                            (if (is-eq permission-type "delete")
                                (get can-delete perms)
                                false
                            )
                        )
                    )
                    false
                )
            )
        )
        false
    )
)

;; Public Functions - File Management
(define-public (upload-file (file-id (string-ascii 64)) (file-hash (buff 32)) (file-size uint) (is-public bool))
    (let (
        (required-deposit (* file-size (var-get storage-price-per-mb)))
        (user-deposit (default-to { balance: u0, locked-balance: u0 } 
            (map-get? UserDeposits { user: tx-sender })))
    )
    (asserts! (>= (get balance user-deposit) required-deposit) err-insufficient-balance)
    (asserts! (is-none (map-get? FileMetadata { file-id: file-id })) err-already-exists)
    
    (map-set FileMetadata
        { file-id: file-id }
        {
            owner: tx-sender,
            file-hash: file-hash,
            file-size: file-size,
            upload-timestamp: block-height,
            last-accessed: block-height,
            access-count: u0,
            is-public: is-public,
            storage-deposit: required-deposit
        }
    )
    
    (map-set UserDeposits
        { user: tx-sender }
        {
            balance: (- (get balance user-deposit) required-deposit),
            locked-balance: (+ (get locked-balance user-deposit) required-deposit)
        }
    )
    
    (var-set total-files (+ (var-get total-files) u1))
    (var-set total-deposits (+ (var-get total-deposits) required-deposit))
    
    (ok true)
)

(define-public (update-file-permissions (file-id (string-ascii 64)) (user principal) (can-read bool) (can-write bool) (can-delete bool))
    (begin
        (asserts! (can-user-access file-id tx-sender "write") err-unauthorized)
        
        (map-set FilePermissions
            { file-id: file-id, user: user }
            { can-read: can-read, can-write: can-write, can-delete: can-delete }
        )
        (ok true)
    )
)

(define-public (delete-file (file-id (string-ascii 64)))
    (let (
        (file-data (unwrap! (map-get? FileMetadata { file-id: file-id }) err-not-found))
        (user-deposit (unwrap! (map-get? UserDeposits { user: tx-sender }) err-not-found))
    )
    (asserts! (can-user-access file-id tx-sender "delete") err-unauthorized)
    
    (map-delete FileMetadata { file-id: file-id })
    (map-delete FilePermissions { file-id: file-id, user: tx-sender })
    
    (map-set UserDeposits
        { user: tx-sender }
        {
            balance: (+ (get balance user-deposit) (get storage-deposit file-data)),
            locked-balance: (- (get locked-balance user-deposit) (get storage-deposit file-data))
        }
    )
    
    (var-set total-files (- (var-get total-files) u1))
    (var-set total-deposits (- (var-get total-deposits) (get storage-deposit file-data)))
    
    (ok true)
)

;; Public Functions - Deposit Management
(define-public (deposit-funds (amount uint))
    (let (
        (current-deposit (default-to { balance: u0, locked-balance: u0 } 
            (map-get? UserDeposits { user: tx-sender })))
    )
    (asserts! (> amount u0) err-invalid-params)
    
    (map-set UserDeposits
        { user: tx-sender }
        {
            balance: (+ (get balance current-deposit) amount),
            locked-balance: (get locked-balance current-deposit)
        }
    )
    
    (ok true)
)

(define-public (withdraw-funds (amount uint))
    (let (
        (current-deposit (unwrap! (map-get? UserDeposits { user: tx-sender }) err-not-found))
        (available-balance (- (get balance current-deposit) (get locked-balance current-deposit)))
    )
    (asserts! (<= amount available-balance) err-insufficient-balance)
    (asserts! (> amount u0) err-invalid-params)
    
    (map-set UserDeposits
        { user: tx-sender }
        {
            balance: (- (get balance current-deposit) amount),
            locked-balance: (get locked-balance current-deposit)
        }
    )
    
    (ok true)
)

;; Public Functions - Role Management
(define-public (set-user-role (user principal) (role (string-ascii 20)))
    (begin
        (asserts! (is-owner tx-sender) err-owner-only)
        
        (map-set UserRoles
            { user: user }
            { role: role }
        )
        (ok true)
    )
)

(define-public (register-storage-node (node-id (string-ascii 64)) (capacity uint))
    (let (
        (current-node (map-get? StorageNodes { node-id: node-id }))
    )
    (asserts! (is-none current-node) err-already-exists)
    (asserts! (> capacity u0) err-invalid-params)
    
    (map-set StorageNodes
        { node-id: node-id }
        {
            operator: tx-sender,
            capacity: capacity,
            used-space: u0,
            is-active: true,
            reward-balance: u0
        }
    )
    (ok true)
)

;; Read-only Functions
(define-read-only (get-file-metadata (file-id (string-ascii 64)))
    (map-get? FileMetadata { file-id: file-id })
)

(define-read-only (get-user-deposit (user principal))
    (map-get? UserDeposits { user: user })
)

(define-read-only (get-file-permissions (file-id (string-ascii 64)) (user principal))
    (map-get? FilePermissions { file-id: file-id, user: user })
)

(define-read-only (get-user-role (user principal))
    (map-get? UserRoles { user: user })
)

(define-read-only (get-storage-node (node-id (string-ascii 64)))
    (map-get? StorageNodes { node-id: node-id })
)

(define-read-only (get-system-stats)
    {
        total-files: (var-get total-files),
        total-deposits: (var-get total-deposits),
        storage-price-per-mb: (var-get storage-price-per-mb)
    }
)

(define-read-only (can-access-file (file-id (string-ascii 64)) (user principal) (permission-type (string-ascii 10)))
    (ok (can-user-access file-id user permission-type))
)