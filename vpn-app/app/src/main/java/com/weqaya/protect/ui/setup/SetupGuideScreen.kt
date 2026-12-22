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
import androidx.compose.material.icons.automirrored.rounded.HelpOutline
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowRight
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.DesktopWindows
import androidx.compose.material.icons.rounded.Devices
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.ExpandLess
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.Language
import androidx.compose.material.icons.rounded.Laptop
import androidx.compose.material.icons.rounded.OpenInNew
import androidx.compose.material.icons.rounded.PhoneAndroid
import androidx.compose.material.icons.rounded.PhoneIphone
import androidx.compose.material.icons.rounded.Router
import androidx.compose.material.icons.rounded.Save
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material.icons.rounded.TouchApp
import androidx.compose.material.icons.rounded.Wifi
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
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
import androidx.compose.ui.res.pluralStringResource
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
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.weqaya.protect.R
import com.weqaya.protect.domain.model.SetupGuide
import com.weqaya.protect.domain.model.SetupStep
import com.weqaya.protect.ui.components.CardShape
import com.weqaya.protect.ui.components.GradientButton
import com.weqaya.protect.ui.components.Gutter
import com.weqaya.protect.ui.components.IconTile
import com.weqaya.protect.ui.components.MascotMessage
import com.weqaya.protect.ui.components.Mood
import com.weqaya.protect.ui.components.ScreenHeader
import com.weqaya.protect.ui.components.SecondaryButton
import com.weqaya.protect.ui.components.SectionTitle
import com.weqaya.protect.ui.components.SegmentedProgress
import com.weqaya.protect.ui.components.WeqayaCard
import com.weqaya.protect.ui.theme.Brand100
import com.weqaya.protect.ui.theme.Brand50
import com.weqaya.protect.ui.theme.Brand500
import com.weqaya.protect.ui.theme.Brand700
import com.weqaya.protect.ui.theme.Brand800
import com.weqaya.protect.ui.theme.Canvas
import com.weqaya.protect.ui.theme.Ink50
import com.weqaya.protect.ui.theme.Ink500
import com.weqaya.protect.ui.theme.Ink600
import com.weqaya.protect.ui.theme.Ink800
import com.weqaya.protect.ui.theme.Mint50
import com.weqaya.protect.ui.theme.Mint700
import com.weqaya.protect.ui.theme.Surface
import java.net.HttpURLConnection
import java.net.URL
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/** Where a parent can open the same guides on the computer they're setting up. */
private const val WEB_GUIDES_URL = "https://www.weekaya.com/dashboard"

@Composable
fun SetupGuideScreen(
    /** Told when a device's steps open, so the tab bar can step aside. */
    onWizard: (Boolean) -> Unit,
    viewModel: SetupGuideViewModel = hiltViewModel(),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    var zoom by remember { mutableStateOf<String?>(null) }

    val wizardOpen = state.openGuide != null
    DisposableEffect(wizardOpen) {
        onWizard(wizardOpen)
        onDispose { onWizard(false) }
    }

    // Back walks the wizard one step at a time, then out to the device list —
    // never straight off the screen from the middle of a setup.
    BackHandler(enabled = wizardOpen) {
        if (!viewModel.previous()) viewModel.close()
    }

    SetupGuideContent(
        state = state,
        onRetry = viewModel::load,
        onOpen = viewModel::open,
        onClose = viewModel::close,
        onNext = viewModel::next,
        onPrev = { if (!viewModel.previous()) viewModel.close() },
        onZoom = { zoom = it },
    )

    zoom?.let { url -> ZoomDialog(url = url, onDismiss = { zoom = null }) }
}

@Composable
fun SetupGuideContent(
    state: SetupGuideUiState,
    onRetry: () -> Unit = {},
    onOpen: (Int) -> Unit = {},
    onClose: () -> Unit = {},
    onNext: () -> Unit = {},
    onPrev: () -> Unit = {},
    onZoom: (String) -> Unit = {},
) {
    Column(Modifier.fillMaxSize().background(Canvas)) {
        val guide = state.current
        ScreenHeader(
            title = guide?.label ?: stringResource(R.string.setup_title),
            onBack = if (guide != null) onClose else null,
            subtitle = if (guide == null) stringResource(R.string.setup_intro_body) else null,
        )

        AnimatedContent(
            targetState = Triple(state.loading, state.error, state.openGuide),
            transitionSpec = { fadeIn() togetherWith fadeOut() },
            modifier = Modifier.weight(1f),
            label = "setup",
        ) { (loading, error, open) ->
            when {
                loading -> MascotMessage(Mood.Focus, stringResource(R.string.setup_loading), Modifier.fillMaxSize())
                error -> MascotMessage(
                    Mood.Worried,
                    stringResource(R.string.setup_error),
                    Modifier.fillMaxSize(),
                    action = stringResource(R.string.action_retry),
                    onAction = onRetry,
                )
                open == null -> DeviceList(guides = state.guides, finished = state.finished, onOpen = onOpen)
                else -> state.guides.getOrNull(open)?.let { g ->
                    Wizard(guide = g, stepIndex = state.step, onNext = onNext, onPrev = onPrev, onZoom = onZoom)
                }
            }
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
            .padding(horizontal = Gutter)
            .padding(top = 10.dp, bottom = 28.dp),
    ) {
        SectionTitle(stringResource(if (picked.isEmpty()) R.string.setup_all_devices else R.string.setup_your_devices))
        DeviceGroup(first, finished, onOpen)

        if (rest.isNotEmpty()) {
            Spacer(Modifier.height(26.dp))
            SectionTitle(stringResource(R.string.setup_other_devices), desc = stringResource(R.string.setup_other_devices_sub))
            DeviceGroup(rest, finished, onOpen)
        }

        Spacer(Modifier.height(20.dp))
        // Following steps on a phone while typing on a laptop is awkward; let them
        // send the same guide to the computer itself.
        SecondaryButton(
            stringResource(R.string.setup_send_to_computer),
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
            icon = Icons.Rounded.Share,
        )
    }
}

@Composable
private fun DeviceGroup(items: List<IndexedValue<SetupGuide>>, finished: Set<String>, onOpen: (Int) -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        items.forEach { (i, g) -> DeviceCard(g, done = g.device in finished, onClick = { onOpen(i) }) }
    }
}

@Composable
private fun DeviceCard(guide: SetupGuide, done: Boolean, onClick: () -> Unit) {
    WeqayaCard(padding = 16.dp, onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            IconTile(
                if (done) Icons.Rounded.Check else deviceIcon(guide.device),
                tint = if (done) Mint700 else Brand500,
                background = if (done) Mint50 else Brand50,
                size = 54.dp,
            )
            Spacer(Modifier.width(14.dp))
            Column(Modifier.weight(1f)) {
                Text(guide.label, style = MaterialTheme.typography.titleLarge, color = Brand800)
                if (guide.device == "android") {
                    // This phone is already covered by the app; this card is for the
                    // others in the house.
                    Text(
                        stringResource(R.string.setup_android_note),
                        style = MaterialTheme.typography.bodySmall,
                        color = Ink600,
                    )
                }
                Text(
                    if (done) {
                        stringResource(R.string.setup_device_done)
                    } else {
                        val steps = guide.steps.size
                        stringResource(
                            R.string.setup_device_meta,
                            pluralStringResource(R.plurals.steps_count, steps, steps),
                            pluralStringResource(R.plurals.minutes_after, guide.minutes, guide.minutes),
                        )
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = if (done) Mint700 else Ink600,
                )
            }
            Icon(Icons.AutoMirrored.Rounded.KeyboardArrowRight, contentDescription = null, tint = Ink500)
        }
    }
}

private fun deviceIcon(device: String): ImageVector = when (device) {
    "windows" -> Icons.Rounded.DesktopWindows
    "mac" -> Icons.Rounded.Laptop
    "android" -> Icons.Rounded.PhoneAndroid
    "iphone" -> Icons.Rounded.PhoneIphone
    "router" -> Icons.Rounded.Router
    else -> Icons.Rounded.Devices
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
            Text(
                stringResource(R.string.setup_step_of, stepIndex + 1, total),
                style = MaterialTheme.typography.labelMedium,
                color = Ink600,
            )
            Spacer(Modifier.height(8.dp))
            SegmentedProgress(stepIndex, total)
            Spacer(Modifier.height(18.dp))

            WeqayaCard {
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

                // Full width, not beside a number badge: the instruction is what
                // gets read, and the progress above already counts.
                if (step.title.isNotBlank()) {
                    Text(step.title, style = MaterialTheme.typography.headlineSmall, color = Brand800)
                    Spacer(Modifier.height(6.dp))
                }
                TemplateText(
                    text = step.detail,
                    values = guide.values,
                    style = MaterialTheme.typography.bodyLarge.copy(fontSize = 17.sp, lineHeight = 31.sp),
                )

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
private fun BottomBar(isFirst: Boolean, isLast: Boolean, onNext: () -> Unit, onPrev: () -> Unit) {
    Column(
        Modifier
            .fillMaxWidth()
            .background(Surface)
            .navigationBarsPadding()
            .padding(horizontal = Gutter, vertical = 14.dp),
    ) {
        // The bridge non-technical users most often miss: the step is done on
        // the OTHER device, and only then confirmed here.
        Text(
            stringResource(R.string.setup_do_then_confirm),
            style = MaterialTheme.typography.bodyMedium,
            color = Ink600,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth(),
        )
        Spacer(Modifier.height(10.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            if (!isFirst) {
                SecondaryButton(stringResource(R.string.action_back), onPrev, Modifier.weight(0.5f))
                Spacer(Modifier.width(10.dp))
            }
            GradientButton(
                text = stringResource(if (isLast) R.string.setup_finish_device else R.string.setup_next_step),
                onClick = onNext,
                modifier = Modifier.weight(1f),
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
            .clip(CardShape)
            .background(Surface)
            .animateContentSize(),
    ) {
        Row(
            Modifier
                .fillMaxWidth()
                .clickable { open = !open }
                .padding(16.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Icon(Icons.AutoMirrored.Rounded.HelpOutline, contentDescription = null, tint = Brand500, modifier = Modifier.size(20.dp))
            Spacer(Modifier.width(10.dp))
            Text(
                stringResource(R.string.setup_trouble),
                style = MaterialTheme.typography.titleMedium,
                color = Brand700,
                modifier = Modifier.weight(1f),
            )
            Icon(if (open) Icons.Rounded.ExpandLess else Icons.Rounded.ExpandMore, contentDescription = null, tint = Ink500)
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

/**
 * Every brace is escaped on purpose: Android's regex engine rejects a bare `}`
 * that the JVM accepts, and a pattern that fails here takes the whole app — and
 * the tunnel with it — down. RegexSafetyTest holds every pattern to this.
 */
private val TOKEN = Regex("""\[\[([^\]]+)\]\]|\{\{([^\}]+)\}\}""")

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
    "Wifi" -> Icons.Rounded.Wifi
    "SquarePen" -> Icons.Rounded.Edit
    "Save" -> Icons.Rounded.Save
    "Search" -> Icons.Rounded.Search
    "Settings" -> Icons.Rounded.Settings
    "Globe" -> Icons.Rounded.Language
    "Plus" -> Icons.Rounded.Add
    "Info" -> Icons.Rounded.Info
    else -> Icons.Rounded.TouchApp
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
                        Icon(Icons.Rounded.OpenInNew, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text(stringResource(R.string.setup_open))
                    }
                }
                TextButton(onClick = { copy(value) }) {
                    Icon(Icons.Rounded.ContentCopy, contentDescription = null, modifier = Modifier.size(16.dp))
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
                CircularProgressIndicator(color = Ink500, strokeWidth = 2.dp, modifier = Modifier.size(24.dp))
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
