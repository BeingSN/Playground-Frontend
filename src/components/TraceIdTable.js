const TraceIdTable = ({ traceId, status, step, value, retries }) => {
  return (
    <div className="trace-id-table mt-4 p-4 border rounded-md shadow">
      <h3 className="font-bold text-lg">Trace ID: {traceId}</h3>
      <div className="status mt-2">
        <span
          className={`status-text ${
            status === "in_progress"
              ? "text-yellow-500"
              : status === "fulfilled"
              ? "text-green-500"
              : "text-red-500"
          }`}
        >
          {status === "in_progress" ? "Processing..." : status}
        </span>
      </div>
      <div className="step mt-2">
        <strong>Step: </strong>
        {step}
      </div>
      {status !== "in_progress" && (
        <div className="result mt-2">
          <div>
            <strong>Value: </strong>
            {value}
          </div>
          <div>
            <strong>Retries: </strong>
            {retries}
          </div>
        </div>
      )}
    </div>
  );
};

export default TraceIdTable;
