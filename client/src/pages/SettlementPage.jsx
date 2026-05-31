import { useEffect, useState } from "react";
import {
  Typography, TextField, MenuItem, Stack, Button, Alert, Card, CardContent,
  Table, TableHead, TableRow, TableCell, TableBody,
} from "@mui/material";
import { members as membersApi, analytics } from "../api/client";
import { formatAmount } from "../utils/format";

const now = new Date();

export default function SettlementPage() {
  const [members, setMembers] = useState([]);
  const [memberId, setMemberId] = useState("");
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => { membersApi.list().then(setMembers); }, []);

  const run = async () => {
    setError("");
    try {
      setResult(await analytics.settlement(memberId, month, year));
    } catch (e) {
      setError(e.message);
      setResult(null);
    }
  };

  return (
    <div>
      <Typography variant="h4" mb={2}>Monthly settlement</Typography>
      <Stack direction="row" spacing={2} mb={3} alignItems="center">
        <TextField
          select
          label="Member"
          value={memberId}
          sx={{ minWidth: 160 }}
          onChange={(e) => setMemberId(e.target.value)}
        >
          {members.map((m) => (
            <MenuItem key={m.id} value={m.id}>{m.name}</MenuItem>
          ))}
        </TextField>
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
        <Button variant="contained" onClick={run} disabled={!memberId}>
          Compute
        </Button>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {result && (
        <>
          <Stack direction="row" spacing={2} mb={3}>
            <SummaryCard label="Contribution" value={formatAmount(result.monthlyContribution)} />
            <SummaryCard label="Income" value={formatAmount(result.income)} />
            <SummaryCard label="Expenses" value={formatAmount(result.expenses)} />
            <SummaryCard label="Net" value={formatAmount(result.net)} />
          </Stack>
          <Typography variant="h6" mb={1}>By category</Typography>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Category</TableCell>
                <TableCell>Type</TableCell>
                <TableCell align="right">Total</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {result.byCategory.map((c) => (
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
