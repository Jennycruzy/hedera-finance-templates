"use client";

import type { useWalletDesk } from "./useWalletDesk";

/**
 * Your own wallet's side of the market: which role it takes, and what it has to do next.
 * Connecting is the header's; this is only what the wallet does once it is connected.
 */
export function WalletPanel({ desk, className = "" }: { desk: ReturnType<typeof useWalletDesk>; className?: string }) {
  const { wallet, role, setRole, walletState, onboardDisabled, busyOnboard, onboard } = desk;
  return (
    <section className={`card bg-base-100 border border-base-300 shadow-sm ${className}`}>
      <div className="card-body gap-4 p-5">
        <div>
          <h2 className="card-title text-lg m-0">Your wallet</h2>
          <p className="m-0 text-sm text-base-content/70">
            Connect HashPack from the header to take the Seller&apos;s or the Buyer&apos;s side of a trade with your own
            testnet account. The demo accounts keep signing for themselves either way.
          </p>
        </div>

        <div className="flex flex-col gap-3 items-start">
          {!wallet.isConfigured && (
            <p id="wallet-config-error" className="text-warning text-sm m-0">
              Set NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID to enable HashPack.
            </p>
          )}

          <div className="flex flex-col gap-1">
            <label className="text-sm text-base-content/70" htmlFor="wallet-role">
              Wallet acts as
            </label>
            <select
              id="wallet-role"
              className="select select-bordered w-full max-w-xs"
              value={role}
              onChange={e => setRole(e.target.value as typeof role)}
            >
              <option value="seller">Seller</option>
              <option value="buyer">Buyer</option>
            </select>
          </div>

          <button
            id="onboard-wallet"
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={onboardDisabled}
            onClick={() => void onboard()}
          >
            {busyOnboard ? "Onboarding…" : "Onboard wallet"}
          </button>

          <p id="wallet-state" className="text-sm text-base-content/70 m-0">
            {walletState}
          </p>
        </div>
      </div>
    </section>
  );
}
