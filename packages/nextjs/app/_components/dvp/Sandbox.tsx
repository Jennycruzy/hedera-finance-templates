"use client";

import { useMemo } from "react";
import { AuditLog } from "~~/app/_components/dvp/AuditLog";
import { HashScanLink } from "~~/app/_components/dvp/HashScanLink";
import { SetupPanel } from "~~/app/_components/dvp/SetupPanel";
import { TradeChanges } from "~~/app/_components/dvp/TradeChanges";
import { TradeTicket } from "~~/app/_components/dvp/TradeTicket";
import { TradesList } from "~~/app/_components/dvp/TradesList";
import { WalletPanel } from "~~/app/_components/dvp/WalletPanel";
import { useMarket } from "~~/app/_components/dvp/useMarket";
import { useWalletDesk } from "~~/app/_components/dvp/useWalletDesk";
import {
  BUYER_INITIAL_PAYMENT,
  SELLER_INITIAL_SECURITY,
  UNVERIFIED_BUYER_INITIAL_PAYMENT,
} from "~~/services/hedera/types";

/** Every control on one page: the original desk, for exploring past the tour. */
export const Sandbox = () => {
  const { market, setMarket, auditEntries, auditTopicId, configLoaded, operatorConfigured } = useMarket();
  const desk = useWalletDesk(market, setMarket);
  const trades = useMemo(() => market?.trades ?? [], [market]);
  const newestTrade = trades[0] ?? null;

  return (
    <div className="w-full flex flex-col gap-6">
      <div className="flex flex-col gap-6">
        <section>
          <p className="text-base-content/80 m-0 max-w-4xl">
            Delivery-versus-payment (DvP) settles a security-for-stablecoin trade in a single Hedera transaction: a
            scheduled transfer carrying both legs. Either the security and the stablecoin both change hands, or neither
            does — there is no escrow contract, just a native transaction the Seller and the Buyer sign at different
            times.
          </p>
        </section>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Left column: what the learner does. */}
          <div className="flex flex-col gap-6 min-w-0">
            <WalletPanel desk={desk} />

            <SetupPanel configLoaded={configLoaded} operatorConfigured={operatorConfigured} onMarket={setMarket} />

            {market && (
              <TradeTicket
                market={market}
                busy={desk.busyPropose}
                onPropose={desk.propose}
                walletSellerReady={desk.walletSellerReady}
              >
                {newestTrade && (
                  <div className="text-sm flex flex-col gap-1">
                    <span>
                      Schedule: <HashScanLink htmlId="schedule-id" hederaId={newestTrade.scheduleId} kind="schedule" />
                    </span>
                    <span>
                      Status: <span id="trade-status">{newestTrade.status}</span>
                    </span>
                    {newestTrade.settlementResult && (
                      <span>
                        Settlement result: <span id="settlement-result">{newestTrade.settlementResult}</span>
                      </span>
                    )}
                    <TradeChanges trade={newestTrade} />
                  </div>
                )}
              </TradeTicket>
            )}
          </div>

          {/* Right column: what the network shows. Scrolls with the page, alongside the left column. */}
          <div className="flex flex-col gap-6 min-w-0">
            {!market && (
              <section className="card border border-dashed border-base-300 p-6 w-full text-sm text-base-content/70">
                <h2 className="font-bold text-lg mb-1 text-base-content">Market, trades and audit log</h2>
                <span>
                  Set up a market to see its token balances here, the trades you propose and their status, and the audit
                  log of every trade event read back from the mirror node.
                </span>
              </section>
            )}
            {market && (
              <section
                id="market"
                className="card bg-base-100 shadow-md border border-base-300 p-6 w-full overflow-x-auto scroll-mt-24"
              >
                <h2 className="font-bold text-lg mb-1">Market</h2>
                <p className="text-xs text-base-content/70 mb-3">
                  Live token ids and balances, read from the mirror node.
                </p>
                <div className="flex flex-wrap gap-6 mb-4 text-sm">
                  <span>
                    Security token:{" "}
                    <HashScanLink htmlId="security-token-id" hederaId={market.securityTokenId} kind="token" />
                  </span>
                  <span>
                    Stablecoin: <HashScanLink htmlId="payment-token-id" hederaId={market.paymentTokenId} kind="token" />
                  </span>
                </div>
                <table className="table table-sm">
                  <thead>
                    <tr>
                      <th>Party</th>
                      <th>Account</th>
                      <th>Security</th>
                      <th>Stablecoin</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Seller</td>
                      <td>
                        <HashScanLink htmlId="seller-account-id" hederaId={market.seller.accountId} kind="account" />
                      </td>
                      <td id="balance-seller-security">{market.seller.balances.security}</td>
                      <td id="balance-seller-payment">{market.seller.balances.payment}</td>
                    </tr>
                    <tr>
                      <td>Buyer</td>
                      <td>
                        <HashScanLink htmlId="buyer-account-id" hederaId={market.buyer.accountId} kind="account" />
                      </td>
                      <td id="balance-buyer-security">{market.buyer.balances.security}</td>
                      <td id="balance-buyer-payment">{market.buyer.balances.payment}</td>
                    </tr>
                    <tr>
                      <td>Unverified buyer</td>
                      <td>
                        <HashScanLink
                          htmlId="unverified-buyer-account-id"
                          hederaId={market.unverifiedBuyer.accountId}
                          kind="account"
                        />
                      </td>
                      <td id="balance-unverified-buyer-security">{market.unverifiedBuyer.balances.security}</td>
                      <td id="balance-unverified-buyer-payment">{market.unverifiedBuyer.balances.payment}</td>
                    </tr>
                    {market.walletSeller && (
                      <tr>
                        <td>Wallet (Seller)</td>
                        <td>
                          <HashScanLink hederaId={market.walletSeller.accountId} kind="account" />
                        </td>
                        <td>{market.walletSeller.balances.security}</td>
                        <td>{market.walletSeller.balances.payment}</td>
                      </tr>
                    )}
                    {market.walletBuyer && (
                      <tr>
                        <td>Wallet (Buyer)</td>
                        <td>
                          <HashScanLink hederaId={market.walletBuyer.accountId} kind="account" />
                        </td>
                        <td>{market.walletBuyer.balances.security}</td>
                        <td>{market.walletBuyer.balances.payment}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
                <span id="starting-position" className="text-xs text-base-content/60 mt-3">
                  Seller starts with {SELLER_INITIAL_SECURITY} security. Buyer starts with{" "}
                  {BUYER_INITIAL_PAYMENT.toLocaleString()} stablecoin. Unverified buyer starts with{" "}
                  {UNVERIFIED_BUYER_INITIAL_PAYMENT.toLocaleString()} stablecoin. A trade moves tokens between parties;
                  it never creates any.
                </span>
              </section>
            )}

            {market && (
              <section className="card bg-base-100 shadow-md border border-base-300 p-6 w-full">
                <h2 className="font-bold text-lg mb-1">Trades</h2>
                <p className="text-xs text-base-content/70 mb-3">Every trade of this market, newest first.</p>
                <TradesList
                  trades={trades}
                  yourTurnScheduleId={desk.yourTurnTrade?.scheduleId ?? null}
                  busyScheduleId={desk.busyScheduleId}
                  canSign={desk.canSign}
                  canCancel={desk.canCancel}
                  onSign={trade => void desk.sign(trade)}
                  onCancel={trade => void desk.cancel(trade)}
                />
              </section>
            )}

            {market && (
              <section className="card bg-base-100 shadow-md border border-base-300 p-6 w-full">
                <h2 className="font-bold text-lg mb-1">Audit log</h2>
                <AuditLog entries={auditEntries} topicId={auditTopicId} />
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
