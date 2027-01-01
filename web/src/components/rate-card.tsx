import { thunkInView } from "./landing-motion";
import { Badge } from "./ui/badge";

const ink: Record<string, "half" | "full"> = {
  "Works today": "full",
  "In progress": "half",
};

const rates = [
  ["Sign in by email link or Google", "No password to remember", "Works today"],
  [
    "Hosted mailboxes",
    "Mail for your domain, stored on your server",
    "In progress",
  ],
  ["Custom domains", "Every one you can verify", "Planned"],
  ["Connected accounts", "Existing mail over IMAP and SMTP", "Planned"],
  ["Aliases", "Persistent, expiring or catch-all", "Planned"],
  ["Masked replies", "Answer without showing your address", "Planned"],
  ["Tracker blocking", "Remote images and pixels kept out", "Planned"],
  ["Search, drafts and attachments", "Across every account", "Planned"],
  ["Backup and restore", "Move to a new server with your mail", "Planned"],
];

export function RateCard({ roadmap }: { roadmap: string }) {
  return (
    <section
      className="wrap pricing"
      id="pricing"
      aria-labelledby="pricing-title"
    >
      <div className="section-head">
        <h2 id="pricing-title">Postage is paid</h2>
        <p>
          There is no paid tier and no licence key. This is the whole price
          list, with what works today and what is still on the{" "}
          <a href={roadmap}>roadmap</a>.
        </p>
      </div>
      <div className="rate-card">
        <table>
          <thead>
            <tr>
              <th scope="col">Service</th>
              <th scope="col">Status</th>
              <th scope="col">Rate</th>
            </tr>
          </thead>
          <tbody>
            {rates.map(([service, detail, status]) => (
              <tr key={service}>
                <th scope="row">
                  {service}
                  <span>{detail}</span>
                </th>
                <td>
                  <Badge ink={ink[status]}>{status}</Badge>
                </td>
                <td>$0</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={2}>
                Total, every month
              </th>
              <td>$0</td>
            </tr>
          </tfoot>
        </table>
        <div className="paid-mark" ref={thunkInView} aria-hidden="true">
          Postage paid
        </div>
      </div>
    </section>
  );
}
