import os
import json
import re
import requests
from typing import List, Dict, Any, Optional
from datetime import datetime

SUPABASE_URL = os.getenv("SUPABASE_URL", "http://localhost:8000")
SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")


class MetricsService:
    """
    Metrics & Trend Analysis Service that extracts historical medical metrics from verified reports,
    preserves exact units/dates, handles composite values (e.g. Blood Pressure 120/80),
    and calculates numerical trends without medical diagnoses.
    """

    def _get_headers(self) -> Dict[str, str]:
        supabase_url = (os.getenv("SUPABASE_URL") or SUPABASE_URL).rstrip("/")
        service_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or SERVICE_ROLE_KEY
        return {
            "Authorization": f"Bearer {service_key}",
            "apikey": service_key,
            "Content-Type": "application/json"
        }

    def _get_url(self) -> str:
        return (os.getenv("SUPABASE_URL") or SUPABASE_URL).rstrip("/")

    def get_all_raw_metrics_for_member(self, member_id: str) -> List[Dict[str, Any]]:
        """
        Compiles raw metric measurements for a family member from health_reports and health_metrics tables.
        """
        headers = self._get_headers()
        url_base = self._get_url()

        raw_items: List[Dict[str, Any]] = []

        # 1. Fetch Health Reports for Member
        reports_res = requests.get(
            f"{url_base}/rest/v1/health_reports?member_id=eq.{member_id}&order=created_at.asc",
            headers=headers
        )
        reports = reports_res.json() if reports_res.status_code == 200 else []

        for r in reports:
            report_id = r.get("id")
            report_date = r.get("report_date")
            created_at = r.get("created_at")

            # Determine measurement date vs upload date
            m_date = report_date if report_date else None
            if report_date:
                disp_date = report_date
            elif created_at:
                u_str = created_at.split("T")[0] if "T" in created_at else created_at
                disp_date = f"Uploaded on {u_str}"
            else:
                disp_date = "Date unavailable"

            ai_summary_str = r.get("ai_summary")
            if ai_summary_str:
                try:
                    payload = json.loads(ai_summary_str)

                    # Extract laboratory tests
                    tests = payload.get("tests", [])
                    for idx, test in enumerate(tests):
                        test_name = (test.get("test_name") or test.get("testName") or "").strip()
                        if not test_name:
                            continue

                        val = str(test.get("value", "")).strip()
                        unit = str(test.get("unit", "")).strip()
                        ref = test.get("reference_range") or test.get("referenceRange", "")
                        flag = test.get("abnormal_flag") or test.get("abnormalFlag", "normal")
                        page_num = test.get("page_number") or test.get("pageNumber") or 1
                        src_text = test.get("source_text") or test.get("sourceText") or f"{test_name}: {val} {unit}"
                        conf = test.get("confidence", 0.95)

                        raw_items.append({
                            "id": f"metric_{report_id}_{idx}",
                            "memberId": member_id,
                            "metricName": test_name,
                            "value": val,
                            "unit": unit,
                            "referenceRange": ref,
                            "statusFlag": flag,
                            "measurementDate": m_date,
                            "displayDate": disp_date,
                            "sourceReportId": report_id,
                            "sourcePageNumber": page_num,
                            "sourceText": src_text,
                            "confidence": conf,
                            "uncertain": conf < 0.7 or not val,
                            "createdAt": created_at
                        })

                    # Extract vitals (e.g. Blood Pressure, Heart Rate)
                    vitals = payload.get("vitals", [])
                    for idx, v in enumerate(vitals):
                        v_name = (v.get("vital_name") or v.get("vitalName") or "").strip()
                        if not v_name:
                            continue

                        val = str(v.get("value", "")).strip()
                        unit = str(v.get("unit", "")).strip()
                        page_num = v.get("page_number") or v.get("pageNumber") or 1
                        src_text = v.get("source_text") or v.get("sourceText") or f"{v_name}: {val} {unit}"
                        conf = v.get("confidence", 0.95)

                        raw_items.append({
                            "id": f"vital_{report_id}_{idx}",
                            "memberId": member_id,
                            "metricName": v_name,
                            "value": val,
                            "unit": unit,
                            "referenceRange": None,
                            "statusFlag": "normal",
                            "measurementDate": m_date,
                            "displayDate": disp_date,
                            "sourceReportId": report_id,
                            "sourcePageNumber": page_num,
                            "sourceText": src_text,
                            "confidence": conf,
                            "uncertain": conf < 0.7 or not val,
                            "createdAt": created_at
                        })

                except Exception:
                    pass

        # 2. Fetch Direct health_metrics Table Entries
        hm_res = requests.get(
            f"{url_base}/rest/v1/health_metrics?member_id=eq.{member_id}&order=created_at.asc",
            headers=headers
        )
        hm_rows = hm_res.json() if hm_res.status_code == 200 else []

        for row in hm_rows:
            raw_items.append({
                "id": row["id"],
                "memberId": member_id,
                "metricName": row["metric_name"],
                "value": str(row.get("metric_value", "")),
                "unit": str(row.get("metric_unit", "")),
                "referenceRange": f"{row.get('normal_min', '')}-{row.get('normal_max', '')}".strip("-"),
                "statusFlag": "normal",
                "measurementDate": row.get("test_date"),
                "displayDate": row.get("test_date") or "Date unavailable",
                "sourceReportId": row.get("report_id"),
                "sourcePageNumber": 1,
                "sourceText": f"{row['metric_name']}: {row.get('metric_value')}",
                "confidence": 1.0,
                "uncertain": False,
                "createdAt": row.get("created_at")
            })

        return raw_items

    def get_available_metric_names(self, user_id: str, member_id: str) -> List[str]:
        """
        Returns unique metric names available for a family member.
        """
        all_metrics = self.get_all_raw_metrics_for_member(member_id)
        unique_names = set(m["metricName"] for m in all_metrics if m.get("metricName"))

        # Case-insensitive deduplication (e.g., "Hemoglobin" and "hemoglobin")
        normalized_names: Dict[str, str] = {}
        for name in sorted(unique_names):
            key = name.strip().lower()
            if key not in normalized_names:
                normalized_names[key] = name.strip()

        return sorted(list(normalized_names.values()))

    def calculate_metric_trend(self, user_id: str, member_id: str, metric_name: str) -> Dict[str, Any]:
        """
        Calculates numerical trend, absolute change, percentage change, and chart series for a specific metric.
        Maintains unit safety, date safety, and handles composite Blood Pressure (120/80) safely.
        """
        all_metrics = self.get_all_raw_metrics_for_member(member_id)

        # Filter items matching metricName (case-insensitive)
        matching_items = [
            m for m in all_metrics
            if m["metricName"].strip().lower() == metric_name.strip().lower()
        ]

        if not matching_items:
            return {
                "metricName": metric_name,
                "unit": "",
                "latestValue": None,
                "previousValue": None,
                "absoluteChange": None,
                "percentageChange": None,
                "direction": "NO_PREVIOUS_VALUE_AVAILABLE",
                "referenceRange": None,
                "chartSeries": [],
                "history": []
            }

        # Sort chronologically by measurementDate or createdAt
        def sort_key(item):
            d = item.get("measurementDate") or item.get("createdAt") or ""
            return d

        matching_items.sort(key=sort_key)

        # Determine primary unit from latest item
        latest_item = matching_items[-1]
        primary_unit = latest_item.get("unit", "")
        ref_range = latest_item.get("referenceRange")

        # Check unit compatibility
        incompatible = [m for m in matching_items if m.get("unit", "").lower() != primary_unit.lower() and m.get("unit")]
        if incompatible:
            # Filter out items with incompatible units from numerical trend
            valid_unit_items = [m for m in matching_items if m.get("unit", "").lower() == primary_unit.lower() or not m.get("unit")]
        else:
            valid_unit_items = matching_items

        # Check for Composite Blood Pressure (e.g., "120/80")
        is_bp = "pressure" in metric_name.lower() or "bp" in metric_name.lower() or "/" in str(latest_item.get("value", ""))

        chart_series = []

        if is_bp:
            for item in valid_unit_items:
                val_str = str(item.get("value", ""))
                sys_val, dia_val = None, None
                match = re.search(r"(\d+)\s*[/]\s*(\d+)", val_str)
                if match:
                    sys_val = float(match.group(1))
                    dia_val = float(match.group(2))

                chart_series.append({
                    "date": item.get("displayDate", "Date unavailable"),
                    "systolic": sys_val,
                    "diastolic": dia_val,
                    "displayValue": f"{val_str} {item.get('unit', '')}".strip()
                })

            latest_val = latest_item.get("value")
            prev_val = valid_unit_items[-2].get("value") if len(valid_unit_items) >= 2 else None

            return {
                "metricName": metric_name,
                "unit": primary_unit,
                "latestValue": latest_val,
                "previousValue": prev_val,
                "absoluteChange": None,
                "percentageChange": None,
                "direction": "COMPOSITE_VALUE",
                "referenceRange": ref_range,
                "chartSeries": chart_series,
                "history": matching_items
            }

        # Handle Scalar Numeric Metric (e.g. Hemoglobin 12.5 g/dL)
        numeric_series = []
        for item in valid_unit_items:
            val_str = str(item.get("value", "")).replace(",", ".")
            match = re.search(r"[-+]?\d*\.\d+|\d+", val_str)
            num_val = float(match.group(0)) if match else None

            if num_val is not None and not item.get("uncertain"):
                item["numericValue"] = num_val
                numeric_series.append(item)
                chart_series.append({
                    "date": item.get("displayDate", "Date unavailable"),
                    "value": num_val,
                    "displayValue": f"{num_val} {primary_unit}".strip()
                })

        if not numeric_series:
            return {
                "metricName": metric_name,
                "unit": primary_unit,
                "latestValue": latest_item.get("value"),
                "previousValue": None,
                "absoluteChange": None,
                "percentageChange": None,
                "direction": "NO_PREVIOUS_VALUE_AVAILABLE",
                "referenceRange": ref_range,
                "chartSeries": chart_series,
                "history": matching_items
            }

        latest_num = numeric_series[-1]["numericValue"]
        if len(numeric_series) >= 2:
            prev_num = numeric_series[-2]["numericValue"]
            abs_change = round(latest_num - prev_num, 2)
            pct_change = round((abs_change / prev_num) * 100, 2) if prev_num != 0 else 0.0

            if abs_change > 0:
                direction = "INCREASED"
            elif abs_change < 0:
                direction = "DECREASED"
            else:
                direction = "UNCHANGED"
        else:
            prev_num = None
            abs_change = None
            pct_change = None
            direction = "NO_PREVIOUS_VALUE_AVAILABLE"

        return {
            "metricName": metric_name,
            "unit": primary_unit,
            "latestValue": latest_num,
            "previousValue": prev_num,
            "absoluteChange": abs_change,
            "percentageChange": pct_change,
            "direction": direction,
            "referenceRange": ref_range,
            "chartSeries": chart_series,
            "history": matching_items
        }


metrics_service = MetricsService()
