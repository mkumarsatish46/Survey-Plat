import { TrendingUp, Users, BarChart3, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const metrics = [
  {
    title: "Overall Engagement",
    value: "76%",
    change: "+2.1%",
    description: "Based on 4,156 survey responses",
    icon: Users,
  },
  {
    title: "Sentiment Analysis", 
    value: "6.2%",
    change: "+1.4%",
    description: "Average sentiment score",
    icon: TrendingUp,
  },
  {
    title: "Attrition Risk",
    value: "28%",
    change: "+2.3%",
    description: "Employees at risk",
    icon: AlertTriangle,
  },
  {
    title: "Average Risk Score",
    value: "18.3%",
    change: "+0.4%",
    description: "Calculated across all metrics",
    icon: BarChart3,
  },
];

const topNegativeTopics = [
  { topic: "Work-Life Balance", department: "Engineering", negative: "Very Negative", sentiment: "2.1%", actions: "Action" },
  { topic: "Career Growth", department: "Sales", negative: "Negative", sentiment: "3.4%", actions: "Action" },
  { topic: "Management Support", department: "Marketing", negative: "Negative", sentiment: "2.8%", actions: "Action" },
  { topic: "Compensation", department: "Customer Support", negative: "Negative", sentiment: "4.1%", actions: "Action" },
  { topic: "Diversity & Inclusion", department: "Finance", negative: "Slightly Negative", sentiment: "1.9%", actions: "Action" },
];

const aiRecommendations = [
  {
    title: "Leadership Survey",
    description: "Deploy new leadership effectiveness survey to help address underlying management concerns.",
    priority: "High",
    action: "Deploy Now"
  },
  {
    title: "Management Training", 
    description: "Implement management training program focused on employee engagement and communication.",
    priority: "Medium",
    action: "Schedule"
  },
  {
    title: "Recognition Program",
    description: "Launch employee recognition program to improve morale and reduce turnover risk.",
    priority: "Medium", 
    action: "Plan"
  }
];

export default function Analytics() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Organization Analytics</h1>
        <p className="text-muted-foreground">Executive-level insights and organizational metrics</p>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-4">
        {metrics.map((metric) => (
          <Card key={metric.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{metric.title}</CardTitle>
              <metric.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metric.value}</div>
              <p className="text-xs text-muted-foreground">{metric.description}</p>
              <div className="flex items-center space-x-2 text-sm mt-2">
                <Badge 
                  variant="secondary" 
                  className={
                    metric.title === "Attrition Risk" 
                      ? "bg-destructive/10 text-destructive" 
                      : "bg-success/10 text-success"
                  }
                >
                  {metric.change}
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Detailed Analytics Dashboard */}
        <Card>
          <CardHeader>
            <CardTitle>Detailed Analytics Dashboard</CardTitle>
            <CardDescription>Advanced visualization and data analysis</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="h-20 bg-primary/10 rounded-lg flex items-center justify-center">
                  <BarChart3 className="h-8 w-8 text-primary" />
                </div>
                <div className="text-sm font-medium">Engagement Trends</div>
              </div>
              <div className="space-y-2">
                <div className="h-20 bg-success/10 rounded-lg flex items-center justify-center">
                  <TrendingUp className="h-8 w-8 text-success" />
                </div>
                <div className="text-sm font-medium">Sentiment Analysis</div>
              </div>
            </div>
            <Button className="w-full">
              View Full Dashboard
            </Button>
          </CardContent>
        </Card>

        {/* AI Recommendations */}
        <Card>
          <CardHeader>
            <CardTitle>AI Recommendations</CardTitle>
            <CardDescription>Automated insights and suggested actions</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {aiRecommendations.map((rec, index) => (
              <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="space-y-1">
                  <div className="font-medium text-sm">{rec.title}</div>
                  <div className="text-xs text-muted-foreground">{rec.description}</div>
                  <Badge 
                    variant="secondary" 
                    className={
                      rec.priority === "High" 
                        ? "bg-destructive/10 text-destructive" 
                        : "bg-warning/10 text-warning"
                    }
                  >
                    {rec.priority}
                  </Badge>
                </div>
                <Button variant="outline" size="sm">
                  {rec.action}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Top Negative Topics */}
      <Card>
        <CardHeader>
          <CardTitle>Top Negative Topics</CardTitle>
          <CardDescription>Areas requiring immediate attention</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-5 gap-4 text-sm font-medium text-muted-foreground border-b pb-2">
              <div>Topic</div>
              <div>Department</div>
              <div>Negative</div>
              <div>Sentiment</div>
              <div>Actions</div>
            </div>
            {topNegativeTopics.map((topic, index) => (
              <div key={index} className="grid grid-cols-5 gap-4 items-center py-2 text-sm">
                <div className="font-medium">{topic.topic}</div>
                <div className="text-muted-foreground">{topic.department}</div>
                <div>
                  <Badge 
                    variant="secondary"
                    className={
                      topic.negative === "Very Negative" 
                        ? "bg-destructive/10 text-destructive"
                        : topic.negative === "Negative"
                        ? "bg-warning/10 text-warning"
                        : "bg-muted/10 text-muted-foreground"
                    }
                  >
                    {topic.negative}
                  </Badge>
                </div>
                <div className="font-medium">{topic.sentiment}</div>
                <div>
                  <Button variant="outline" size="sm">
                    Action
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}