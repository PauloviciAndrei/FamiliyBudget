import { useState } from "react";
import {
  Typography, TextField, Stack, Button, Alert, Card, CardContent,
  Table, TableHead, TableRow, TableCell, TableBody,
} from "@mui/material";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { analytics } from "../api/client";
import { formatAmount } from "../utils/format";

const now = new Date();

export default function ReportPage() {
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  const run = async () => {
    setError("");
    try {
      setReport(await analytics.monthlyReport(month, year));
    } catch (e) {
      setError(e.message);
      setReport(null);
    }
  };

  return (
    <div>
      <Stack direction="row" alignItems="center" mb={2} sx={{ width: "100%" }}>
        <Typography variant="h4" sx={{ flex: 1, mr: 3 }}>Monthly household report</Typography>
        <Button variant="outlined" onClick={() => window.print()} disabled={!report}>
          Print
        </Button>
      </Stack>

      <Stack direction="row" spacing={2} mb={3} alignItems="center">
        <TextField
          label="Month"
          type="number"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          sx={{ width: 100 }}
        />
        <TextField
          label="Year"
          type="number"
          value={year}
          onChange={(e) => setYear(e.target.value)}
          sx={{ width: 120 }}
        />
        <Button variant="contained" onClick={run}>Generate</Button>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {report && (
        <>
          <Stack direction="row" spacing={2} mb={3}>
            <SummaryCard label="Income" value={formatAmount(report.totals.income)} />
            <SummaryCard label="Expenses" value={formatAmount(report.totals.expenses)} />
            <SummaryCard label="Net" value={formatAmount(report.totals.net)} />
          </Stack>

          <Typography variant="h6" mb={1}>Income vs expenses per member</Typography>
          <div style={{ width: "100%", height: 300 }}>
            <ResponsiveContainer>
              <BarChart data={report.byMember}>
                <XAxis dataKey="memberName" />
                <YAxis tickFormatter={formatAmount} />
                <Tooltip formatter={(value) => formatAmount(value)} />
                <Legend />
                <Bar dataKey="income" fill="#2e7d32" />
                <Bar dataKey="expenses" fill="#c62828" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <Typography variant="h6" mt={3} mb={1}>Per member</Typography>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Member</TableCell>
                <TableCell align="right">Contribution</TableCell>
                <TableCell align="right">Income</TableCell>
                <TableCell align="right">Expenses</TableCell>
                <TableCell align="right">Net</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {report.byMember.map((m) => (
                <TableRow key={m.memberId}>
                  <TableCell>{m.memberName}</TableCell>
                  <TableCell align="right">{formatAmount(m.monthlyContribution)}</TableCell>
                  <TableCell align="right">{formatAmount(m.income)}</TableCell>
                  <TableCell align="right">{formatAmount(m.expenses)}</TableCell>
                  <TableCell align="right">{formatAmount(m.net)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <Typography variant="h6" mt={3} mb={1}>Per category</Typography>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Category</TableCell>
                <TableCell>Type</TableCell>
                <TableCell align="right">Total</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {report.byCategory.map((c) => (
                <TableRow key={c.categoryId}>
                  <TableCell>{c.categoryName}</TableCell>
                  <TableCell>{c.type}</TableCell>
                  <TableCell align="right">{formatAmount(c.total)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>
      )}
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
