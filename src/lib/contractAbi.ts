export const ALVENA_MULTISIG_ABI = [
  'function owners(uint256) view returns (address)',
  'function isOwner(address) view returns (bool)',
  'function numConfirmationsRequired() view returns (uint256)',
  'function isConfirmed(uint256, address) view returns (bool)',
  'function transactions(uint256) view returns (address to, uint256 value, bytes data, bool executed, uint256 numConfirmations)',
  'function getOwners() view returns (address[])',
  'function getTransactionCount() view returns (uint256)',
  'function submitTransaction(address _to, uint256 _value, bytes _data) returns (uint256)',
  'function confirmTransaction(uint256 _txIndex)',
  'function executeTransaction(uint256 _txIndex)',
  'function revokeConfirmation(uint256 _txIndex)',
] as const;

export const ERC20_MINIMAL_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)',
  'function name() view returns (string)',
] as const;
