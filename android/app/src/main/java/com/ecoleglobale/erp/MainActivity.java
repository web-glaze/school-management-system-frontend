
package com.ecoleglobale.erp;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.view.Gravity;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.ProgressBar;

import androidx.activity.EdgeToEdge;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private FrameLayout splashOverlay;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        FrameLayout root = findViewById(android.R.id.content);

        splashOverlay = new FrameLayout(this);
        splashOverlay.setBackgroundColor(Color.WHITE);

        ImageView splashImage = new ImageView(this);
        splashImage.setImageResource(R.drawable.splash);
        splashImage.setScaleType(ImageView.ScaleType.FIT_CENTER);

        splashOverlay.addView(splashImage,
            new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        );

        FrameLayout spinnerContainer = new FrameLayout(this);

        GradientDrawable circle = new GradientDrawable();
        circle.setShape(GradientDrawable.OVAL);
        circle.setColor(Color.argb(150, 0, 0, 0));
        spinnerContainer.setBackground(circle);

        ProgressBar spinner = new ProgressBar(
            this, null, android.R.attr.progressBarStyleLarge
        );

        spinner.setIndeterminateTintList(
            android.content.res.ColorStateList.valueOf(Color.WHITE)
        );

        FrameLayout.LayoutParams spinnerParams =
            new FrameLayout.LayoutParams(42, 42, Gravity.CENTER);

        spinnerContainer.addView(spinner, spinnerParams);

        FrameLayout.LayoutParams containerParams =
            new FrameLayout.LayoutParams(
                64, 64,
                Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL
            );

        containerParams.bottomMargin = 48;

        splashOverlay.addView(spinnerContainer, containerParams);

        root.addView(splashOverlay,
            new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        );

        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            if (splashOverlay != null) {
                root.removeView(splashOverlay);
                splashOverlay = null;
            }
        }, 5000);
    }
}
