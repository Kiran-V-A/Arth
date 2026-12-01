from collections import defaultdict
from datetime import date, timedelta
import numpy as np
from sklearn.ensemble import GradientBoostingRegressor
from app.models import Transaction
from app.schemas import DailyForecastPointSchema, ForecastResponse


def compute_income_forecast(transactions: list[Transaction], days: int = 7) -> ForecastResponse:
    horizon = max(1, min(14, days))
    daily_totals: dict[date, int] = defaultdict(int)

    for tx in transactions:
        if tx.deleted_at is not None or tx.type != "income" or tx.amount_paise <= 0:
            continue
        try:
            d = date.fromisoformat(tx.occurred_at[:10])
            daily_totals[d] += int(tx.amount_paise)
        except ValueError:
            continue

    days_of_data = len(daily_totals)
    if days_of_data < 7:
        return ForecastResponse(
            status="insufficient_data",
            days_of_data=days_of_data,
            total_min_paise=0,
            total_expected_paise=0,
            total_max_paise=0,
            confidence="low",
            source="on_device_dow",
            daily=[],
        )

    sorted_dates = sorted(daily_totals.keys())
    today = date.today()

    # 21+ days -> scikit-learn GradientBoostingRegressor (LightGBM-equivalent GBDT)
    if days_of_data >= 21:
        X = []
        y = []
        values_list = [daily_totals[d] for d in sorted_dates]
        for idx, d in enumerate(sorted_dates):
            rolling_7 = float(np.mean(values_list[max(0, idx - 7) : idx + 1]))
            X.append([d.weekday(), 1 if d.weekday() >= 5 else 0, d.day, rolling_7])
            y.append(daily_totals[d])

        model = GradientBoostingRegressor(n_estimators=40, max_depth=3, random_state=42)
        model.fit(np.array(X), np.array(y))

        residuals = np.abs(np.array(y) - model.predict(np.array(X)))
        band = int(max(5000, np.percentile(residuals, 75)))
        recent_avg = float(np.mean(values_list[-7:]))

        points: list[DailyForecastPointSchema] = []
        for offset in range(1, horizon + 1):
            target = today + timedelta(days=offset)
            feat = np.array([[target.weekday(), 1 if target.weekday() >= 5 else 0, target.day, recent_avg]])
            pred = max(0, int(round(float(model.predict(feat)[0]))))
            min_p = max(0, pred - band)
            max_p = pred + band
            # JS day_of_week convention: 0 = Sun .. 6 = Sat
            js_dow = (target.weekday() + 1) % 7
            points.append(
                DailyForecastPointSchema(
                    date_iso=target.isoformat(),
                    day_of_week=js_dow,
                    min_paise=min_p,
                    expected_paise=pred,
                    max_paise=max_p,
                )
            )

        return ForecastResponse(
            status="ok",
            days_of_data=days_of_data,
            total_min_paise=sum(p.min_paise for p in points),
            total_expected_paise=sum(p.expected_paise for p in points),
            total_max_paise=sum(p.max_paise for p in points),
            confidence="high",
            source="backend_ml",
            daily=points,
        )

    # 7-20 days -> day-of-week historical average
    dow_buckets: dict[int, list[int]] = defaultdict(list)
    all_vals: list[int] = []
    for d, total in daily_totals.items():
        dow_buckets[d.weekday()].append(total)
        all_vals.append(total)
    overall_avg = int(round(sum(all_vals) / len(all_vals)))
    overall_min = min(all_vals)
    overall_max = max(all_vals)

    points = []
    for offset in range(1, horizon + 1):
        target = today + timedelta(days=offset)
        bucket = dow_buckets.get(target.weekday(), [])
        if bucket:
            expected = int(round(sum(bucket) / len(bucket)))
            min_p = min(expected, min(bucket))
            max_p = max(expected, max(bucket))
        else:
            expected = overall_avg
            min_p = min(expected, overall_min)
            max_p = max(expected, overall_max)
        js_dow = (target.weekday() + 1) % 7
        points.append(
            DailyForecastPointSchema(
                date_iso=target.isoformat(),
                day_of_week=js_dow,
                min_paise=min_p,
                expected_paise=expected,
                max_paise=max_p,
            )
        )

    return ForecastResponse(
        status="ok",
        days_of_data=days_of_data,
        total_min_paise=sum(p.min_paise for p in points),
        total_expected_paise=sum(p.expected_paise for p in points),
        total_max_paise=sum(p.max_paise for p in points),
        confidence="medium" if days_of_data >= 14 else "low",
        source="on_device_dow",
        daily=points,
    )
