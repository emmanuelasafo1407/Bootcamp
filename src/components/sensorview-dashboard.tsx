"use client";

import { useState, useEffect, useMemo } from "react";
import { db } from "@/lib/firebase";
import { ref, onValue, off, remove } from "firebase/database";
import type { SensorData } from "@/lib/types";
import { format } from "date-fns";
import type { DateRange } from "react-day-picker";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  Thermometer,
  Droplets,
  Calendar as CalendarIcon,
  FileDown,
  Trash2,
  AlertCircle,
  BarChart,
  Wind,
} from "lucide-react";

const chartConfig = {
  temperature: {
    label: "Temp",
    color: "hsl(var(--chart-1))",
  },
  humidity: {
    label: "Humidity",
    color: "hsl(var(--chart-2))",
  },
  soil_moisture_percent: {
    label: "Soil Moisture",
    color: "hsl(var(--chart-1))",
  },
};

export default function SensorViewDashboard() {
  const [allData, setAllData] = useState<SensorData[]>([]);
  const [filteredData, setFilteredData] = useState<SensorData[]>([]);
  const [date, setDate] = useState<DateRange | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isClearConfirmOpen, setClearConfirmOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const sensorLogsRef = ref(db, "sensor_logs");
    const listener = onValue(
      sensorLogsRef,
      (snapshot) => {
        const rawData = snapshot.val();
        if (rawData) {
          const dataArray: SensorData[] = Object.values(rawData);
          const sortedData = dataArray.sort((a, b) => b.timestamp - a.timestamp);
          setAllData(sortedData);
        } else {
          setAllData([]);
        }
        setLoading(false);
        setError(null);
      },
      (error) => {
        console.error("Firebase read failed:", error);
        setError("Failed to connect to Firebase. Please check your connection and configuration.");
        setLoading(false);
      }
    );

    return () => {
      off(sensorLogsRef, "value", listener);
    };
  }, []);
  
  useEffect(() => {
    if (!date?.from) {
      setFilteredData(allData);
      return;
    }

    const fromTimestamp = date.from.getTime() / 1000;
    const toTimestamp = date.to ? date.to.getTime() / 1000 + 86399 : fromTimestamp + 86399; // Full day

    const data = allData.filter(
      (item) => item.timestamp >= fromTimestamp && item.timestamp <= toTimestamp
    );
    setFilteredData(data);
  }, [allData, date]);


  const latestReading = useMemo(() => filteredData[0] || null, [filteredData]);
  const chartData = useMemo(() => filteredData.slice(0, 100).reverse(), [filteredData]);

  const handleExportCSV = () => {
    const headers = "timestamp,datetime,temperature,humidity,soil_moisture_percent,soil_moisture_raw";
    const csvRows = allData.map(d => 
      [d.timestamp, d.datetime, d.temperature, d.humidity, d.soil_moisture_percent, d.soil_moisture_raw].join(',')
    );
    const csvContent = [headers, ...csvRows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    const fileName = `sensor_data_${format(new Date(), 'yyyyMMdd_HHmmss')}.csv`;
    link.setAttribute("download", fileName);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: "Success", description: "Data exported to CSV." });
  };

  const handleClearData = async () => {
    try {
      await remove(ref(db, "sensor_logs"));
      toast({ title: "Success", description: "All sensor data has been cleared." });
    } catch (e) {
      console.error(e);
      toast({ variant: "destructive", title: "Error", description: "Failed to clear data." });
    } finally {
      setClearConfirmOpen(false);
    }
  };
  
  if (loading) {
    return (
      <main className="p-4 md:p-8 space-y-6">
        <Skeleton className="h-10 w-1/4" />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-40 w-full rounded-lg" />
            <Skeleton className="h-40 w-full rounded-lg" />
            <Skeleton className="h-40 w-full rounded-lg" />
        </div>
        <div className="grid gap-6 md:grid-cols-2">
            <Skeleton className="h-80 w-full rounded-lg" />
            <Skeleton className="h-80 w-full rounded-lg" />
        </div>
        <Skeleton className="h-96 w-full rounded-lg" />
      </main>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen items-center justify-center p-8">
        <Alert variant="destructive" className="max-w-md">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Connection Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <main className="p-4 md:p-8">
      <header className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-primary to-purple-500 text-transparent bg-clip-text">SensorView Dashboard</h1>
        <div className="flex items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                id="date"
                variant={"outline"}
                className={cn(
                  "w-[300px] justify-start text-left font-normal",
                  !date && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {date?.from ? (
                  date.to ? (
                    <>
                      {format(date.from, "LLL dd, y")} -{" "}
                      {format(date.to, "LLL dd, y")}
                    </>
                  ) : (
                    format(date.from, "LLL dd, y")
                  )
                ) : (
                  <span>Pick a date range</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                initialFocus
                mode="range"
                defaultMonth={date?.from}
                selected={date}
                onSelect={setDate}
                numberOfMonths={2}
              />
            </PopoverContent>
          </Popover>
          <Button onClick={handleExportCSV} disabled={allData.length === 0}><FileDown className="mr-2" /> Export CSV</Button>
          <Button variant="destructive" onClick={() => setClearConfirmOpen(true)} disabled={allData.length === 0}><Trash2 className="mr-2" /> Clear Data</Button>
        </div>
      </header>
      
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-8">
        <Card className="p-6 relative overflow-hidden">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Temperature</p>
              <p className="text-4xl font-bold mt-2">{latestReading?.temperature.toFixed(1) ?? 'N/A'}&deg;C</p>
            </div>
            <div className="p-3 bg-primary/10 rounded-full">
              <Thermometer className="text-primary" />
            </div>
          </div>
          <div className="absolute -bottom-8 -right-8 opacity-10">
            <Thermometer size={120} className="text-primary" />
          </div>
        </Card>
        <Card className="p-6 relative overflow-hidden">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Humidity</p>
              <p className="text-4xl font-bold mt-2">{latestReading?.humidity.toFixed(1) ?? 'N/A'}%</p>
            </div>
            <div className="p-3 bg-primary/10 rounded-full">
              <Droplets className="text-primary" />
            </div>
          </div>
           <div className="absolute -bottom-8 -right-8 opacity-10">
            <Droplets size={120} className="text-primary" />
          </div>
        </Card>
        <Card className="p-6 relative overflow-hidden">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Soil Moisture</p>
              <p className="text-4xl font-bold mt-2">{latestReading?.soil_moisture_percent.toFixed(1) ?? 'N/A'}%</p>
            </div>
            <div className="p-3 bg-primary/10 rounded-full">
              <Wind className="text-primary" />
            </div>
          </div>
           <div className="absolute -bottom-8 -right-8 opacity-10">
            <Wind size={120} className="text-primary" />
          </div>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 mb-8">
         <Card>
            <CardHeader>
                <CardTitle>Temperature & Humidity</CardTitle>
                <CardDescription>Last {chartData.length} readings</CardDescription>
            </CardHeader>
            <CardContent>
                <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
                  <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                      <defs>
                          <linearGradient id="colorTemp" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="var(--color-temperature)" stopOpacity={0.4}/>
                              <stop offset="95%" stopColor="var(--color-temperature)" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorHum" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="var(--color-humidity)" stopOpacity={0.4}/>
                              <stop offset="95%" stopColor="var(--color-humidity)" stopOpacity={0}/>
                          </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="datetime" tickFormatter={(time) => format(new Date(time), 'HH:mm')} tickLine={false} axisLine={false} />
                      <YAxis yAxisId="left" unit="°C" stroke="hsl(var(--chart-1))" tickLine={false} axisLine={false} />
                      <YAxis yAxisId="right" orientation="right" unit="%" stroke="hsl(var(--chart-2))" tickLine={false} axisLine={false} />
                      <Tooltip content={<ChartTooltipContent indicator="dot" />} />
                      <Legend />
                      <Area yAxisId="left" type="natural" dataKey="temperature" name="Temp" strokeWidth={2} stroke="var(--color-temperature)" fill="url(#colorTemp)" />
                      <Area yAxisId="right" type="natural" dataKey="humidity" name="Humidity" strokeWidth={2} stroke="var(--color-humidity)" fill="url(#colorHum)" />
                  </AreaChart>
                </ChartContainer>
            </CardContent>
         </Card>
         <Card>
             <CardHeader>
                 <CardTitle>Soil Moisture</CardTitle>
                 <CardDescription>Last {chartData.length} readings (%)</CardDescription>
             </CardHeader>
             <CardContent>
                <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
                   <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                       <defs>
                          <linearGradient id="colorSoil" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="var(--color-soil_moisture_percent)" stopOpacity={0.4}/>
                              <stop offset="95%" stopColor="var(--color-soil_moisture_percent)" stopOpacity={0}/>
                          </linearGradient>
                       </defs>
                       <CartesianGrid strokeDasharray="3 3" vertical={false} />
                       <XAxis dataKey="datetime" tickFormatter={(time) => format(new Date(time), 'HH:mm')} tickLine={false} axisLine={false} />
                       <YAxis unit="%" tickLine={false} axisLine={false} />
                       <Tooltip content={<ChartTooltipContent indicator="dot" />} />
                       <Legend />
                       <Area type="natural" dataKey="soil_moisture_percent" name="Soil Moisture" strokeWidth={2} stroke="var(--color-soil_moisture_percent)" fill="url(#colorSoil)" />
                   </AreaChart>
                </ChartContainer>
             </CardContent>
         </Card>
      </div>

      <Card>
        <CardHeader>
            <CardTitle>Sensor Data Log</CardTitle>
            <CardDescription>Displaying {filteredData.length} of {allData.length} total readings.</CardDescription>
        </CardHeader>
        <CardContent>
            <div className="relative h-[400px] overflow-auto border rounded-md">
                <Table>
                    <TableHeader className="sticky top-0 bg-background z-10">
                        <TableRow>
                            <TableHead>Date & Time</TableHead>
                            <TableHead className="text-right">Temp. (°C)</TableHead>
                            <TableHead className="text-right">Humidity (%)</TableHead>
                            <TableHead className="text-right">Soil Moisture (%)</TableHead>
                            <TableHead className="text-right">Soil Moisture (Raw)</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredData.length > 0 ? (
                            filteredData.map(d => (
                                <TableRow key={d.timestamp}>
                                    <TableCell>{format(new Date(d.datetime), 'PPpp')}</TableCell>
                                    <TableCell className="text-right font-mono">{d.temperature.toFixed(2)}</TableCell>
                                    <TableCell className="text-right font-mono">{d.humidity.toFixed(2)}</TableCell>
                                    <TableCell className="text-right font-mono">{d.soil_moisture_percent.toFixed(2)}</TableCell>
                                    <TableCell className="text-right font-mono">{d.soil_moisture_raw}</TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center h-24">No data available for the selected range.</TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </CardContent>
      </Card>

      <AlertDialog open={isClearConfirmOpen} onOpenChange={setClearConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete all sensor data from the database.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleClearData} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Yes, delete all data
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
