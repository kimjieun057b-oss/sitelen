import StatusBadge, { type ScanStatus } from "@/components/domain/StatusBadge";

export type CheckResult = {
  checkId: string;
  category: string;
  severity: string;
  evidence: string;
  recommendation: string;
  status: ScanStatus;
  verificationMethod: string;
};

type CheckResultItemProps = {
  result: CheckResult;
};

export default function CheckResultItem({ result }: CheckResultItemProps) {
  return (
    <li>
      <div>
        <h4>{result.checkId}</h4>
        <StatusBadge status={result.status} />
      </div>
      <dl>
        <div>
          <dt>분류</dt>
          <dd>{result.category}</dd>
        </div>
        <div>
          <dt>심각도</dt>
          <dd>{result.severity}</dd>
        </div>
        <div>
          <dt>근거</dt>
          <dd>{result.evidence}</dd>
        </div>
        <div>
          <dt>권장 조치</dt>
          <dd>{result.recommendation}</dd>
        </div>
        <div>
          <dt>검증 방법</dt>
          <dd>{result.verificationMethod}</dd>
        </div>
      </dl>
    </li>
  );
}
