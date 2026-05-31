import { useEffect, useState } from "react";
import { Typography, Stack, Card, CardContent, Alert } from "@mui/material";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from "recharts";
import { analytics } from "../api/client";
import { formatAmount } from "../utils/format";

const now = new Date();

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    analytics
      .dashboard(now.getMonth() + 1, now.getFullYear())
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) return <Typography>Loading…</Typography>;

  return (
    <div>
      <Typography variant="h4" mb={1}>Dashboard</Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        Current month: {data.month}/{data.year}
      </Typography>

      <Stack direction="row" spacing={2} mb={4}>
        <SummaryCard label="Members" value={data.memberCount} />
        <SummaryCard label="Income" value={formatAmount(data.totals.income)} />
        <SummaryCard label="Expenses" value={formatAmount(data.totals.expenses)} />
        <SummaryCard label="Net" value={formatAmount(data.totals.net)} />
      </Stack>

      <Typography variant="h6" mb={1}>Spending by category</Typography>
      <div style={{ width: "100%", height: 300 }}>
        <ResponsiveContainer>
          <BarChart data={data.byCategory}>
            <XAxis dataKey="categoryName" />
            <YAxis tickFormatter={formatAmount} />
            <Tooltip formatter={(value) => formatAmount(value)} />
            <Bar dataKey="total" fill="#1976d2" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function SummaryCard({ label, value }) {
  return (
    <Card sx={{ minWidth: 140 }}>
      <CardContent>
        <Typography variant="body2" color="text.secondary">{label}</Typography>
        <Typography variant="h5">{value}</Typography>
      </CardContent>
    </Card>
  );
}
