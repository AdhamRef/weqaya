package com.weqaya.protect.ui.setup

import android.content.Intent
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Build
import android.util.LruCache
import android.widget.Toast
import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.rememberTransformableState
import androidx.compose.foundation.gestures.transformable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.InlineTextContent
import androidx.compose.foundation.text.appendInlineContent
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.HelpOutline
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.DesktopWindows
import androidx.compose.material.icons.filled.Devices
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.ExpandLess
import androidx.compose.material.icons.filled.ExpandMore
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Language
import androidx.compose.material.icons.filled.Laptop
import androidx.compose.material.icons.filled.OpenInNew
import androidx.compose.material.icons.filled.PhoneAndroid
import androidx.compose.material.icons.filled.PhoneIphone
import androidx.compose.material.icons.filled.Router
import androidx.compose.material.icons.filled.Save
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.TouchApp
import androidx.compose.material.icons.filled.Wifi
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.Placeholder
import androidx.compose.ui.text.PlaceholderVerticalAlign
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextLinkStyles
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.withLink
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.weqaya.protect.R
import com.weqaya.protect.domain.model.SetupGuide
import com.weqaya.protect.domain.model.SetupStep
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.auroraBackground
import com.weqaya.protect.ui.theme.Brand100
import com.weqaya.protect.ui.theme.Brand50
import com.weqaya.protect.ui.theme.Brand500
import com.weqaya.protect.ui.theme.Brand700
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Ink100
import com.weqaya.protect.ui.theme.Ink400
import com.weqaya.protect.ui.theme.Ink50
import com.weqaya.protect.ui.theme.Ink500
import com.weqaya.protect.ui.theme.Ink800
import com.weqaya.protect.ui.theme.Mint300
import com.weqaya.protect.ui.theme.Mint400
import com.weqaya.protect.ui.theme.Mint50
import com.weqaya.protect.ui.theme.Mint600
import com.weqaya.protect.ui.theme.Surface
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.net.HttpURLConnection
import java.net.URL

/** Where a parent can open the same guides on the computer they're setting up. */
private const val WEB_GUIDES_URL = "https://www.weekaya.com/dashboard"

@Composable
fun SetupGuideScreen(
    onBack: () -> Unit,
    viewModel: SetupGuideViewModel = hiltViewModel(),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    var zoom by remember { mutableStateOf<String?>(null) }

    // Back walks the wizard one step at a time, then out to the device list —
    // never straight off the screen from the middle of a setup.
    BackHandler(enabled = state.openGuide != null) {
        if (!viewModel.previous()) viewModel.close()
    }

    Column(
        Modifier
            .fillMaxSize()
            .auroraBackground(),
    ) {
        val guide = state.current
        TopBar(
            title = guide?.label ?: stringResource(R.string.setup_title),
            onBack = { if (guide != null) viewModel.close() else onBack() },
        )

        AnimatedContent(
            targetState = Triple(state.loading, state.error, state.openGuide),
            transitionSpec = { fadeIn() togetherWith fadeOut() },
            modifier = Modifier.weight(1f),
            label = "setup",
        ) { (loading, error, open) ->
            when {
                loading -> LoadingState()
                error -> ErrorState(onRetry = viewModel::load)
                open == null -> DeviceList(
                    guides = state.guides,
                    finished = state.finished,
                    onOpen = viewModel::open,
                )
                else -> state.guides.getOrNull(open)?.let { g ->
                    Wizard(
                        guide = g,
                        stepIndex = state.step,
                        onNext = viewModel::next,
                        onPrev = { if (!viewModel.previous()) viewModel.close() },
                        onZoom = { zoom = it },
                    )
                }
            }
        }
    }

    zoom?.let { url -> ZoomDialog(url = url, onDismiss = { zoom = null }) }
}

/* ── Chrome ────────────────────────────────────────────────────────── */

@Composable
private fun TopBar(title: String, onBack: () -> Unit) {
    Row(
        Modifier
            .fillMaxWidth()
            .padding(horizontal = 8.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        IconButton(onClick = onBack) {
            Icon(
                Icons.AutoMirrored.Filled.ArrowBack,
                contentDescription = stringResource(R.string.action_back),
                tint = Ink500,
            )
        }
        Text(
            text = title,
            style = MaterialTheme.typography.titleLarge,
            color = MaterialTheme.colorScheme.primary,
        )
    }
}

@Composable
private fun LoadingState() {
    Column(
        Modifier.fillMaxSize(),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        CircularProgressIndicator(color = Brand500, strokeWidth = 3.dp)
        Spacer(Modifier.height(16.dp))
        Text(stringResource(R.string.setup_loading), style = MaterialTheme.typography.bodyMedium, color = Ink500)
    }
}

@Composable
private fun ErrorState(onRetry: () -> Unit) {
    Column(
        Modifier
            .fillMaxSize()
            .padding(32.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(
            stringResource(R.string.setup_error),
            style = MaterialTheme.typography.titleMedium,
            color = Brand800,
            textAlign = TextAlign.Center,
        )
        Spacer(Modifier.height(16.dp))
        OutlinedButton(onClick = onRetry, shape = RoundedCornerShape(16.dp)) {
            Text(stringResource(R.string.action_retry))
        }
    }
}

/* ── Device list ───────────────────────────────────────────────────── */

@Composable
private fun DeviceList(
    guides: List<SetupGuide>,
    finished: Set<String>,
    onOpen: (Int) -> Unit,
) {
    val context = LocalContext.current
    val picked = guides.withIndex().filter { it.value.chosen }
    val others = guides.withIndex().filter { !it.value.chosen }
    // Older accounts carry no pick at all: then everything is simply "devices".
    val (first, rest) = if (picked.isEmpty()) others to emptyList() else picked to others

    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp)
            .padding(bottom = 32.dp),
    ) {
        IntroCard()

        Spacer(Modifier.height(22.dp))
        SectionTitle(stringResource(R.string.setup_your_devices))
        first.forEach { (i, g) ->
            DeviceCard(g, done = g.device in finished, onClick = { onOpen(i) })
            Spacer(Modifier.height(10.dp))
        }

        if (rest.isNotEmpty()) {
            Spacer(Modifier.height(14.dp))
            SectionTitle(stringResource(R.string.setup_other_devices))
            Text(
                stringResource(R.string.setup_other_devices_sub),
                style = MaterialTheme.typography.bodySmall,
                color = Ink500,
            )
            Spacer(Modifier.height(10.dp))
            rest.forEach { (i, g) ->
                DeviceCard(g, done = g.device in finished, onClick = { onOpen(i) })
                Spacer(Modifier.height(10.dp))
            }
        }

        Spacer(Modifier.height(14.dp))
        // Following steps on a phone while typing on a laptop is awkward; let them
        // send the same guide to the computer itself.
        OutlinedButton(
            onClick = {
                runCatching {
                    context.startActivity(
                        Intent.createChooser(
                            Intent(Intent.ACTION_SEND)
                                .setType("text/plain")
                                .putExtra(Intent.EXTRA_TEXT, WEB_GUIDES_URL),
                            null,
                        ),
                    )
                }
            },
            shape = RoundedCornerShape(18.dp),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
            modifier = Modifier
                .fillMaxWidth()
                .height(54.dp),
        ) {
            Icon(Icons.Filled.Share, contentDescription = null, modifier = Modifier.size(18.dp))
            Spacer(Modifier.width(8.dp))
            Text(stringResource(R.string.setup_send_to_computer), style = MaterialTheme.typography.labelLarge)
        }
    }
}

@Composable
private fun IntroCard() {
    Row(
        Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(24.dp))
            .background(Brand50)
            .padding(18.dp),
        verticalAlignment = Alignment.Top,
    ) {
        Box(
            Modifier
                .size(44.dp)
                .clip(RoundedCornerShape(14.dp))
                .background(Brand500),
            contentAlignment = Alignment.Center,
        ) {
            Icon(Icons.Filled.Devices, contentDescription = null, tint = Color.White, modifier = Modifier.size(24.dp))
        }
        Spacer(Modifier.width(14.dp))
        Column {
            Text(stringResource(R.string.setup_intro_title), style = MaterialTheme.typography.titleMedium, color = Brand800)
            Spacer(Modifier.height(4.dp))
            Text(stringResource(R.string.setup_intro_body), style = MaterialTheme.typography.bodyMedium, color = Brand700)
        }
    }
}

@Composable
private fun SectionTitle(text: String) {
    Text(
        text,
        style = MaterialTheme.typography.titleLarge,
        color = Brand800,
        modifier = Modifier.padding(bottom = 6.dp),
    )
}

@Composable
private fun DeviceCard(guide: SetupGuide, done: Boolean, onClick: () -> Unit) {
    val shape = RoundedCornerShape(22.dp)
    Row(
        Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(if (done) Mint50 else Surface)
            .border(BorderStroke(1.dp, if (done) Mint300 else MaterialTheme.colorScheme.outlineVariant), shape)
            .clickable(onClick = onClick)
            .padding(16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            Modifier
                .size(52.dp)
                .clip(RoundedCornerShape(16.dp))
                .background(if (done) Mint400 else Brand50),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                if (done) Icons.Filled.Check else deviceIcon(guide.device),
                contentDescription = null,
                tint = if (done) Color.White else Brand500,
                modifier = Modifier.size(26.dp),
            )
        }
        Spacer(Modifier.width(14.dp))
        Column(Modifier.weight(1f)) {
            Text(guide.label, style = MaterialTheme.typography.titleMedium, color = Brand800)
            if (guide.device == "android") {
                // This phone is already covered by the app; this card is for the
                // others in the house.
                Text(
                    stringResource(R.string.setup_android_note),
                    style = MaterialTheme.typography.bodySmall,
                    color = Ink500,
                )
            }
            Spacer(Modifier.height(2.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Filled.Schedule, contentDescription = null, tint = Ink400, modifier = Modifier.size(14.dp))
                Spacer(Modifier.width(4.dp))
                Text(
                    if (done) stringResource(R.string.setup_device_done)
                    else stringResource(R.string.setup_device_meta, guide.steps.size, guide.minutes),
                    style = MaterialTheme.typography.labelMedium,
                    color = if (done) Mint600 else Ink400,
                )
            }
        }
        Icon(
            Icons.AutoMirrored.Filled.KeyboardArrowRight,
            contentDescription = null,
            tint = Ink400,
        )
    }
}

private fun deviceIcon(device: String): ImageVector = when (device) {
    "windows" -> Icons.Filled.DesktopWindows
    "mac" -> Icons.Filled.Laptop
    "android" -> Icons.Filled.PhoneAndroid
    "iphone" -> Icons.Filled.PhoneIphone
    "router" -> Icons.Filled.Router
    else -> Icons.Filled.Devices
}

/* ── Wizard: one step at a time ────────────────────────────────────── */

@Composable
private fun Wizard(
    guide: SetupGuide,
    stepIndex: Int,
    onNext: () -> Unit,
    onPrev: () -> Unit,
    onZoom: (String) -> Unit,
) {
    val step = guide.steps.getOrNull(stepIndex) ?: return
    val total = guide.steps.size
    val isLast = stepIndex == total - 1
    val scroll = rememberScrollState()

    Column(Modifier.fillMaxSize()) {
        Column(
            Modifier
                .weight(1f)
                .verticalScroll(scroll)
                .padding(horizontal = 20.dp)
                .padding(bottom = 24.dp),
        ) {
            StepProgress(current = stepIndex, total = total)
            Spacer(Modifier.height(18.dp))

            Column(
                Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(26.dp))
                    .background(Surface)
                    .border(BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant), RoundedCornerShape(26.dp))
                    .padding(18.dp),
            ) {
                if (stepIndex == 0 && guide.intro.isNotBlank()) {
                    Text(
                        guide.intro,
                        style = MaterialTheme.typography.bodyMedium,
                        color = Brand800,
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(16.dp))
                            .background(Brand50)
                            .padding(14.dp),
                    )
                    Spacer(Modifier.height(16.dp))
                }

                Row(verticalAlignment = Alignment.Top) {
                    Box(
                        Modifier
                            .size(40.dp)
                            .clip(RoundedCornerShape(13.dp))
                            .background(Brand500),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            "${stepIndex + 1}",
                            style = MaterialTheme.typography.titleLarge,
                            color = Color.White,
                        )
                    }
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        if (step.title.isNotBlank()) {
                            Text(step.title, style = MaterialTheme.typography.titleLarge, color = Brand800)
                            Spacer(Modifier.height(4.dp))
                        }
                        TemplateText(
                            text = step.detail,
                            values = guide.values,
                            style = MaterialTheme.typography.bodyLarge.copy(fontSize = 17.sp, lineHeight = 31.sp),
                        )
                    }
                }

                CopyValues(step = step, values = guide.values)

                step.screenshots.forEachIndexed { i, url ->
                    Spacer(Modifier.height(14.dp))
                    Screenshot(url = url, number = i + 1, onClick = { onZoom(url) })
                }
            }

            if (guide.troubleshooting.isNotEmpty()) {
                Spacer(Modifier.height(14.dp))
                Troubleshooting(guide)
            }
        }

        BottomBar(isFirst = stepIndex == 0, isLast = isLast, onNext = onNext, onPrev = onPrev)
    }
}

@Composable
private fun StepProgress(current: Int, total: Int) {
    Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
        Text(
            stringResource(R.string.setup_step_of, current + 1, total),
            style = MaterialTheme.typography.labelLarge,
            color = Brand500,
        )
        Spacer(Modifier.height(8.dp))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            repeat(total) { i ->
                Box(
                    Modifier
                        .weight(1f)
                        .height(8.dp)
                        .clip(CircleShape)
                        .background(
                            when {
                                i < current -> Mint400
                                i == current -> Brand500
                                else -> Brand100
                            },
                        ),
                )
            }
        }
    }
}

@Composable
private fun BottomBar(isFirst: Boolean, isLast: Boolean, onNext: () -> Unit, onPrev: () -> Unit) {
    Column(
        Modifier
            .fillMaxWidth()
            .background(Surface)
            .border(BorderStroke(1.dp, Ink100))
            .navigationBarsPadding()
            .padding(horizontal = 20.dp, vertical = 12.dp),
    ) {
        // The bridge non-technical users most often miss: the step is done on
        // the OTHER device, and only then confirmed here.
        Text(
            stringResource(R.string.setup_do_then_confirm),
            style = MaterialTheme.typography.bodySmall,
            color = Ink500,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth(),
        )
        Spacer(Modifier.height(10.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            if (!isFirst) {
                OutlinedButton(
                    onClick = onPrev,
                    shape = RoundedCornerShape(20.dp),
                    modifier = Modifier.height(58.dp),
                ) {
                    Text(stringResource(R.string.action_back), style = MaterialTheme.typography.labelLarge)
                }
                Spacer(Modifier.width(10.dp))
            }
            GradientButton(
                text = stringResource(if (isLast) R.string.setup_finish_device else R.string.setup_next_step),
                onClick = onNext,
                modifier = Modifier.weight(1f),
                leadingIcon = {
                    Icon(Icons.Filled.Check, contentDescription = null, tint = Color.White, modifier = Modifier.size(20.dp))
                },
            )
        }
    }
}

@Composable
private fun Troubleshooting(guide: SetupGuide) {
    var open by rememberSaveable(guide.device) { mutableStateOf(false) }
    Column(
        Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(20.dp))
            .background(Surface.copy(alpha = 0.8f))
            .border(BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant), RoundedCornerShape(20.dp))
            .animateContentSize(),
    ) {
        Row(
            Modifier
                .fillMaxWidth()
                .clickable { open = !open }
                .padding(16.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Icon(Icons.AutoMirrored.Filled.HelpOutline, contentDescription = null, tint = Brand500, modifier = Modifier.size(20.dp))
            Spacer(Modifier.width(10.dp))
            Text(
                stringResource(R.string.setup_trouble),
                style = MaterialTheme.typography.titleMedium,
                color = Brand700,
                modifier = Modifier.weight(1f),
            )
            Icon(if (open) Icons.Filled.ExpandLess else Icons.Filled.ExpandMore, contentDescription = null, tint = Ink500)
        }
        if (open) {
            Column(Modifier.padding(start = 16.dp, end = 16.dp, bottom = 16.dp)) {
                guide.troubleshooting.forEach { tip ->
                    Text(tip.q, style = MaterialTheme.typography.titleMedium, color = Brand800)
                    Spacer(Modifier.height(2.dp))
                    TemplateText(text = tip.a, values = guide.values, style = MaterialTheme.typography.bodyMedium.copy(color = Ink500))
                    CopyValues(text = tip.a, values = guide.values)
                    Spacer(Modifier.height(12.dp))
                }
            }
        }
    }
}

/* ── Step text: inline [[icons]] and {{tap-to-copy}} values ────────── */

private val TOKEN = Regex("""\[\[([^\]]+)]]|\{\{([^}]+)}}""")

/** Keys/literals in `{{…}}` within a text, in order, de-duplicated. */
private fun copyTokens(text: String): List<String> =
    TOKEN.findAll(text).mapNotNull { it.groups[2]?.value }.distinct().toList()

@Composable
private fun rememberCopier(): (String) -> Unit {
    val clipboard = LocalClipboardManager.current
    val context = LocalContext.current
    val copied = stringResource(R.string.setup_copied)
    return { value ->
        clipboard.setText(AnnotatedString(value))
        // Android 13+ confirms clipboard writes itself; a second toast is noise.
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            Toast.makeText(context, copied, Toast.LENGTH_SHORT).show()
        }
    }
}

@Composable
private fun TemplateText(
    text: String,
    values: Map<String, String>,
    style: androidx.compose.ui.text.TextStyle,
) {
    val copy = rememberCopier()
    val icons = mutableSetOf<String>()
    val annotated = buildAnnotatedString {
        var last = 0
        TOKEN.findAll(text).forEach { m ->
            append(text.substring(last, m.range.first))
            val icon = m.groups[1]?.value
            if (icon != null) {
                icons += icon
                appendInlineContent(icon, " ")
            } else {
                val value = values[m.groups[2]!!.value] ?: m.groups[2]!!.value
                withLink(
                    LinkAnnotation.Clickable(
                        tag = value,
                        styles = TextLinkStyles(
                            SpanStyle(color = Brand500, fontWeight = FontWeight.Bold, background = Brand50),
                        ),
                    ) { copy(value) },
                ) {
                    // LTR isolate: an IP or hostname must not be mirrored by the
                    // surrounding Arabic.
                    append("⁦ $value ⁩")
                }
            }
            last = m.range.last + 1
        }
        append(text.substring(last))
    }
    val inline = icons.associateWith { name ->
        InlineTextContent(Placeholder(26.sp, 26.sp, PlaceholderVerticalAlign.Center)) {
            Box(
                Modifier
                    .fillMaxSize()
                    .clip(RoundedCornerShape(7.dp))
                    .background(Brand50),
                contentAlignment = Alignment.Center,
            ) {
                Icon(inlineIcon(name), contentDescription = null, tint = Brand500, modifier = Modifier.size(16.dp))
            }
        }
    }
    Text(annotated, style = style.copy(color = if (style.color == Color.Unspecified) Ink800 else style.color), inlineContent = inline)
}

/** Lucide icon names used in the web guides → their Material equivalents. */
private fun inlineIcon(name: String): ImageVector = when (name) {
    "Wifi" -> Icons.Filled.Wifi
    "SquarePen" -> Icons.Filled.Edit
    "Save" -> Icons.Filled.Save
    "Search" -> Icons.Filled.Search
    "Settings" -> Icons.Filled.Settings
    "Globe" -> Icons.Filled.Language
    "Plus" -> Icons.Filled.Add
    "Info" -> Icons.Filled.Info
    else -> Icons.Filled.TouchApp
}

/**
 * The values a step asks the parent to type, as big rows with a copy button —
 * an inline chip inside a sentence is a small target for an older thumb.
 */
@Composable
private fun CopyValues(step: SetupStep, values: Map<String, String>) =
    CopyValues(text = step.detail, values = values)

@Composable
private fun CopyValues(text: String, values: Map<String, String>) {
    val tokens = copyTokens(text)
    if (tokens.isEmpty()) return
    val copy = rememberCopier()
    val context = LocalContext.current
    Spacer(Modifier.height(14.dp))
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        tokens.forEach { key ->
            val value = values[key] ?: key
            val isLink = value.startsWith("http")
            Row(
                Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(Ink50)
                    .border(BorderStroke(1.dp, Brand100), RoundedCornerShape(16.dp))
                    .padding(start = 14.dp, end = 6.dp, top = 6.dp, bottom = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    "⁦$value⁩",
                    style = MaterialTheme.typography.titleMedium,
                    color = Ink800,
                    maxLines = 2,
                    modifier = Modifier.weight(1f),
                )
                if (isLink) {
                    TextButton(onClick = {
                        runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(value))) }
                    }) {
                        Icon(Icons.Filled.OpenInNew, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text(stringResource(R.string.setup_open))
                    }
                }
                TextButton(onClick = { copy(value) }) {
                    Icon(Icons.Filled.ContentCopy, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(4.dp))
                    Text(stringResource(R.string.setup_copy))
                }
            }
        }
    }
}

/* ── Screenshots ───────────────────────────────────────────────────── */

/** A handful of decoded screenshots, so paging back and forth doesn't refetch. */
private val imageCache = LruCache<String, ImageBitmap>(16)

/** Fetch and decode, downsampled to roughly screen width to keep memory sane. */
private fun loadBitmap(url: String): ImageBitmap? {
    val conn = (URL(url).openConnection() as HttpURLConnection).apply {
        connectTimeout = 10_000
        readTimeout = 15_000
    }
    val bytes = try {
        if (conn.responseCode !in 200..299) return null
        conn.inputStream.use { it.readBytes() }
    } finally {
        conn.disconnect()
    }
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
    var sample = 1
    while (bounds.outWidth / (sample * 2) >= 1080) sample *= 2
    val opts = BitmapFactory.Options().apply { inSampleSize = sample }
    return BitmapFactory.decodeByteArray(bytes, 0, bytes.size, opts)?.asImageBitmap()
}

@Composable
private fun rememberRemoteImage(url: String): ImageBitmap? {
    val image by produceState(initialValue = imageCache.get(url), url) {
        if (value == null) {
            value = withContext(Dispatchers.IO) { runCatching { loadBitmap(url) }.getOrNull() }
                ?.also { imageCache.put(url, it) }
        }
    }
    return image
}

@Composable
private fun Screenshot(url: String, number: Int, onClick: () -> Unit) {
    val image = rememberRemoteImage(url)
    Box(
        Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(18.dp))
            .background(Ink50)
            .border(BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant), RoundedCornerShape(18.dp))
            .clickable(enabled = image != null, onClick = onClick),
    ) {
        if (image != null) {
            Image(
                bitmap = image,
                contentDescription = stringResource(R.string.setup_picture, number),
                contentScale = ContentScale.FillWidth,
                modifier = Modifier.fillMaxWidth(),
            )
        } else {
            Box(
                Modifier
                    .fillMaxWidth()
                    .aspectRatio(16f / 10f),
                contentAlignment = Alignment.Center,
            ) {
                CircularProgressIndicator(color = Ink400, strokeWidth = 2.dp, modifier = Modifier.size(24.dp))
            }
        }
        Text(
            stringResource(R.string.setup_picture, number),
            style = MaterialTheme.typography.labelMedium,
            color = Color.White,
            modifier = Modifier
                .padding(10.dp)
                .clip(CircleShape)
                .background(Brand800.copy(alpha = 0.75f))
                .padding(horizontal = 10.dp, vertical = 3.dp),
        )
    }
}

/** Full-screen, pinch-to-zoom view of one screenshot. Tap anywhere to close. */
@Composable
private fun ZoomDialog(url: String, onDismiss: () -> Unit) {
    val image = rememberRemoteImage(url)
    var scale by remember { mutableFloatStateOf(1f) }
    var offsetX by remember { mutableFloatStateOf(0f) }
    var offsetY by remember { mutableFloatStateOf(0f) }
    val transform = rememberTransformableState { zoom, pan, _ ->
        scale = (scale * zoom).coerceIn(1f, 5f)
        offsetX += pan.x
        offsetY += pan.y
    }
    Dialog(onDismissRequest = onDismiss, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        Box(
            Modifier
                .fillMaxSize()
                .background(Color.Black.copy(alpha = 0.92f))
                .clickable(onClick = onDismiss),
            contentAlignment = Alignment.Center,
        ) {
            image?.let {
                Image(
                    bitmap = it,
                    contentDescription = null,
                    contentScale = ContentScale.Fit,
                    modifier = Modifier
                        .fillMaxWidth()
                        .transformable(transform)
                        .graphicsLayer(
                            scaleX = scale,
                            scaleY = scale,
                            translationX = offsetX,
                            translationY = offsetY,
                        ),
                )
            }
            Text(
                stringResource(R.string.setup_zoom_hint),
                style = MaterialTheme.typography.labelMedium,
                color = Color.White.copy(alpha = 0.8f),
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .navigationBarsPadding()
                    .padding(24.dp),
            )
        }
    }
}
