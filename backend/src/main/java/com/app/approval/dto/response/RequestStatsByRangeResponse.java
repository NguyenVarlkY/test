package com.app.approval.dto.response;

public class RequestStatsByRangeResponse {

    private long today;
    private long last3Days;
    private long last7Days;
    private long last30Days;

    public RequestStatsByRangeResponse() {}

    public RequestStatsByRangeResponse(long today, long last3Days, long last7Days, long last30Days) {
        this.today = today;
        this.last3Days = last3Days;
        this.last7Days = last7Days;
        this.last30Days = last30Days;
    }

    public long getToday() { return today; }
    public void setToday(long today) { this.today = today; }

    public long getLast3Days() { return last3Days; }
    public void setLast3Days(long last3Days) { this.last3Days = last3Days; }

    public long getLast7Days() { return last7Days; }
    public void setLast7Days(long last7Days) { this.last7Days = last7Days; }

    public long getLast30Days() { return last30Days; }
    public void setLast30Days(long last30Days) { this.last30Days = last30Days; }
}
